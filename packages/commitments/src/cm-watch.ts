// Vigilancia de las referencias del Consejo de Ministros (Fase 13). Solo genera ALERTAS para revisión humana.
//  · iniciativa_legislativa: todo proyecto o anteproyecto de ley y todo real decreto-ley (un primer paso de muchas
//    promesas legislativas); una persona decide si corresponde a alguna promesa.
//  · norma_afectada: el título cita una norma afectada por un compromiso con metodología aprobada (mismas normas que
//    vigila el BOE).
import type { CmReference } from '@ag/connectors';
import { sqlValue } from '@ag/indicators/sql';
import type { Db } from '@ag/indicators';
import { watchedNorms, type WatchedNorm } from './boe-watch.ts';

export interface CmAlertDraft {
  rule: 'iniciativa_legislativa' | 'norma_afectada';
  date: string;
  url: string;
  ministry: string;
  type: string;
  title: string;
  commitmentId: string | null;
  detail: string;
}

const LEGISLATIVE = new Set(['proyecto_ley', 'anteproyecto_ley', 'real_decreto_ley']);
const TYPE_LABEL: Record<string, string> = { proyecto_ley: 'Proyecto de ley', anteproyecto_ley: 'Anteproyecto de ley', real_decreto_ley: 'Real decreto-ley' };

export function matchCmReference(ref: CmReference, norms: WatchedNorm[]): CmAlertDraft[] {
  const out: CmAlertDraft[] = [];
  for (const it of ref.items) {
    const base = { date: ref.date, url: ref.url, ministry: it.ministry, type: it.type, title: it.title };
    if (LEGISLATIVE.has(it.type)) {
      out.push({ ...base, rule: 'iniciativa_legislativa', commitmentId: null,
        detail: `${TYPE_LABEL[it.type]} aprobado por el Consejo de Ministros: revisar si corresponde a alguna promesa (posible «en ejecución»).` });
    }
    for (const n of norms) {
      if (it.title.includes(n.shortName)) {
        out.push({ ...base, rule: 'norma_afectada', commitmentId: n.commitmentId,
          detail: `El asunto cita «${n.shortName}», afectada por el compromiso. Revisar si la modifica o la deroga.` });
      }
    }
  }
  return out;
}

export function insertCmAlertSql(a: CmAlertDraft, runId: string | null): string {
  return `INSERT OR IGNORE INTO cm_alerts (id, rule, cm_date, ministry, item_type, title, url, commitment_id, detail, fetch_run_id) VALUES (${[
    crypto.randomUUID(), a.rule, a.date, a.ministry, a.type, a.title, a.url, a.commitmentId, a.detail, runId,
  ].map(sqlValue).join(', ')});`;
}

/** Revisa las referencias dadas y deja las alertas (repetirlo no duplica nada). */
export async function watchCmReferences(db: Db, refs: CmReference[], opts: { runId?: string | null; norms?: WatchedNorm[] } = {}) {
  const norms = opts.norms ?? await watchedNorms(db);
  const drafts = refs.flatMap((r) => matchCmReference(r, norms));
  if (drafts.length) await db.exec(drafts.map((d) => insertCmAlertSql(d, opts.runId ?? null)));
  const [p] = await db.query<{ n: number }>(`SELECT COUNT(*) AS n FROM cm_alerts WHERE status = 'pendiente'`);
  return { items: refs.reduce((s, r) => s + r.items.length, 0), matches: drafts.length, pending: p?.n ?? 0, norms: norms.length };
}
