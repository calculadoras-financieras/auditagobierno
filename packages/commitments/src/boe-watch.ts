// Vigilancia del BOE. Solo genera ALERTAS para revisión humana; nunca evalúa ni publica.
//  · Diaria: nombramientos del Presidente del Gobierno y de ministros (para verificar la legislatura)
//    y disposiciones cuyo título cita una norma afectada por un compromiso con metodología aprobada.
//  · Mensual: estado de derogación de las normas cuya derogación está comprometida (API de legislación consolidada).
import { fetchBoeSumario, fetchText, type BoeItem } from '@ag/connectors';
import { insertSql } from '@ag/indicators/sql';
import type { Db } from '@ag/indicators';
import { z } from 'zod';

export interface WatchedNorm {
  boeId: string;
  shortName: string; // «Ley 12/2023», «Ley Orgánica 1/2024»…
  commitmentId: string;
  derogationWatch: boolean;
}

/** «Ley 12/2023, de 24 de mayo, por…» → «Ley 12/2023». */
export function shortNormName(title: string): string {
  return title.split(/,\s+de\s+\d/)[0]!.trim();
}

/** Normas vigiladas: las de las metodologías aprobadas y vigentes de compromisos publicados. */
export async function watchedNorms(db: Db): Promise<WatchedNorm[]> {
  const rows = await db.query<{ commitment_id: string; formula_json: string }>('SELECT commitment_id, formula_json FROM v_public_methodologies');
  const out: WatchedNorm[] = [];
  for (const r of rows) {
    let f: { normas_afectadas?: { boe_id: string; titulo: string }[]; comprobacion_automatica?: string | null };
    try { f = JSON.parse(r.formula_json); } catch { continue; }
    const derog = /derogad/i.test(f.comprobacion_automatica ?? '');
    for (const n of f.normas_afectadas ?? []) {
      out.push({ boeId: n.boe_id, shortName: shortNormName(n.titulo), commitmentId: r.commitment_id, derogationWatch: derog });
    }
  }
  return out;
}

export interface AlertDraft {
  rule: 'nombramiento_presidente' | 'nombramiento_ministro' | 'norma_afectada' | 'derogacion';
  item: Pick<BoeItem, 'identificador' | 'titulo' | 'fechaPublicacion' | 'urlHtml' | 'urlPdf'>;
  commitmentId: string | null;
  suggestedStatus: string | null;
  detail: string;
}

/** Reglas sobre los títulos del sumario (sin interpretar: solo coincidencias literales). */
export function matchSumario(items: BoeItem[], norms: WatchedNorm[]): AlertDraft[] {
  const out: AlertDraft[] = [];
  for (const it of items) {
    const t = it.titulo;
    if (/por el que se nombra Presidente del Gobierno/i.test(t)) {
      out.push({ rule: 'nombramiento_presidente', item: it, commitmentId: null, suggestedStatus: null, detail: 'Posible toma de posesión: revisar para registrar la legislatura como verificada.' });
    } else if (/por el que se nombran? Ministr/i.test(t)) {
      out.push({ rule: 'nombramiento_ministro', item: it, commitmentId: null, suggestedStatus: null, detail: 'Nombramiento de ministro: revisar para registrar la composición del Gobierno.' });
    }
    for (const n of norms) {
      if (t.includes(n.shortName) && it.identificador !== n.boeId) {
        out.push({
          rule: 'norma_afectada', item: it, commitmentId: n.commitmentId, suggestedStatus: null,
          detail: `El título cita «${n.shortName}», afectada por el compromiso. Revisar si modifica o deroga la norma.`,
        });
      }
    }
  }
  return out;
}

const MetaSchema = z.object({
  data: z.union([z.array(z.record(z.string(), z.unknown())), z.record(z.string(), z.unknown())]),
});

/** Consulta en la API de legislación consolidada si una norma figura como derogada. */
export async function derogationStatus(boeId: string, fetchImpl?: typeof fetch): Promise<{ derogated: boolean; date: string | null; title: string; url: string }> {
  if (!/^BOE-A-\d{4}-\d+$/.test(boeId)) throw new Error(`Identificador del BOE no válido: ${boeId}`);
  const url = `https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/${boeId}/metadatos`;
  const res = await fetchText('boe', url, fetchImpl ? { fetchImpl } : {});
  if (res.status === 404) throw new Error(`Norma no encontrada en el BOE: ${boeId}`);
  const parsed = MetaSchema.parse(JSON.parse(res.text));
  const m = (Array.isArray(parsed.data) ? parsed.data[0] : parsed.data) ?? {};
  const flag = String(m['estatus_derogacion'] ?? '').toUpperCase();
  if (flag !== 'S' && flag !== 'N') throw new Error(`Respuesta del BOE sin estatus_derogacion reconocible para ${boeId}`);
  return {
    derogated: flag === 'S',
    date: typeof m['fecha_derogacion'] === 'string' ? (m['fecha_derogacion'] as string) : null,
    title: String(m['titulo'] ?? boeId),
    url: `https://www.boe.es/buscar/act.php?id=${boeId}`,
  };
}

/** Inserta alertas nuevas (las repetidas se ignoran gracias al índice único). */
export function alertSql(a: AlertDraft, runId: string | null): string {
  return insertSql('boe_alerts', {
    id: `${a.item.identificador}--${a.rule}${a.commitmentId ? `--${a.commitmentId}` : ''}`,
    rule: a.rule, boe_id: a.item.identificador, publication_date: a.item.fechaPublicacion || null, title: a.item.titulo.slice(0, 2000),
    url_html: a.item.urlHtml, url_pdf: a.item.urlPdf, commitment_id: a.commitmentId, suggested_status: a.suggestedStatus,
    detail: a.detail, fetch_run_id: runId,
  }).replace(/^INSERT INTO/, 'INSERT OR IGNORE INTO');
}

/** Vigilancia diaria de un rango de días (idempotente). */
export async function watchBoeDays(db: Db, days: string[], opts: { fetchImpl?: typeof fetch; runId: string }) {
  const norms = await watchedNorms(db);
  const found: AlertDraft[] = [];
  let published = 0;
  for (const day of days) {
    const s = await fetchBoeSumario(day, opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {});
    if (!s) continue;
    published++;
    found.push(...matchSumario(s.items, norms));
  }
  await db.exec(found.map((a) => alertSql(a, opts.runId)));
  const pending = await db.query<{ n: number }>(`SELECT COUNT(*) AS n FROM boe_alerts WHERE status = 'pendiente'`);
  return { daysWithBoe: published, matches: found.length, pending: pending[0]?.n ?? 0, norms: norms.length };
}

/** Comprobación mensual de derogaciones: si una norma vigilada figura derogada, alerta con «cumplido» sugerido. */
export async function checkDerogations(db: Db, opts: { fetchImpl?: typeof fetch; runId: string }) {
  const norms = (await watchedNorms(db)).filter((n) => n.derogationWatch);
  const results: { boeId: string; derogated: boolean }[] = [];
  const statements: string[] = [];
  for (const n of norms) {
    const st = await derogationStatus(n.boeId, opts.fetchImpl);
    results.push({ boeId: n.boeId, derogated: st.derogated });
    if (st.derogated) {
      statements.push(alertSql({
        rule: 'derogacion', commitmentId: n.commitmentId, suggestedStatus: 'cumplido',
        item: { identificador: n.boeId, titulo: st.title, fechaPublicacion: st.date ? `${st.date.slice(0, 4)}-${st.date.slice(4, 6)}-${st.date.slice(6, 8)}` : '', urlHtml: st.url, urlPdf: null },
        detail: `La API de legislación consolidada del BOE indica que «${n.shortName}» está derogada${st.date ? ` (fecha ${st.date})` : ''}. Según la metodología aprobada, se propone «Cumplido»; requiere revisión humana.`,
      }, opts.runId));
    }
  }
  await db.exec(statements);
  return results;
}

export const sqlDate = (d: Date) => d.toISOString().slice(0, 10);
export const lastDays = (n: number, today = new Date()) =>
  Array.from({ length: n }, (_, i) => sqlDate(new Date(today.getTime() - (n - 1 - i) * 86_400_000)));
