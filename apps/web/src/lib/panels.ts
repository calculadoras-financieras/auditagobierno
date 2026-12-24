// Datos para los paneles gráficos (portada, listados): minigráficas de indicadores y su relación con compromisos.
// Solo vistas públicas. Ninguna cifra se calcula con IA: son las series oficiales tal como se capturaron.
import { renderSparkline } from './sparkline.ts';
import { fmtNumber, midDate } from './chart.ts';
import { formatPeriod, isProvisional } from './format.ts';

export interface SparkInfo {
  indicatorId: string;
  name: string;
  organism: string;
  categoryId: string | null;
  svg: string; // minigráfica compacta (paneles de compromiso)
  svgWide: string; // minigráfica ancha (paneles de indicador)
  value: string; // último valor con unidad corta
  period: string; // periodo del último valor, en español
  periodicity: string;
  unit: string;
  /** Mismo periodo del año anterior, para comparar sin trampas de temporada; null si no está publicado. */
  yearAgo: { value: string; period: string } | null;
  /** 1 = más alto que hace un año, −1 = más bajo, 0 = igual. No dice si eso es bueno o malo. */
  trend: 1 | 0 | -1 | null;
  points: { t: string; v: number }[]; // últimos 5 años (imágenes para compartir)
  provisional: boolean;
  /** Fin del periodo del último dato (AAAA-MM-DD). */
  lastEnd: string;
}

const unitShort = (u: string) => (u.startsWith('%') ? ' %' : '');

/** Minigráfica de los últimos 5 años de cada indicador publicado. */
export async function loadIndicatorSparks(db: D1Database): Promise<Map<string, SparkInfo>> {
  const [inds, obs] = await db.batch([
    db.prepare('SELECT id, name, organism, unit, periodicity, category_id FROM v_public_indicators'),
    db.prepare(
      // Solo hacen falta los últimos 5 años de cada serie: se piden 7 de margen (el corte exacto se aplica abajo).
      `SELECT indicator_id, period, period_start, period_end, value_numeric, data_status
         FROM v_observations_current
        WHERE value_numeric IS NOT NULL AND period_end >= date('now', '-7 years')
        ORDER BY indicator_id, period_start`,
    ),
  ]);
  const rows = (obs?.results ?? []) as { indicator_id: string; period: string; period_start: string; period_end: string; value_numeric: number; data_status: string }[];
  // Agrupar una sola vez por indicador (antes se recorría la lista completa para cada indicador).
  const byIndicator = new Map<string, typeof rows>();
  for (const r of rows) {
    const list = byIndicator.get(r.indicator_id);
    if (list) list.push(r); else byIndicator.set(r.indicator_id, [r]);
  }
  const out = new Map<string, SparkInfo>();
  for (const i of (inds?.results ?? []) as { id: string; name: string; organism: string; unit: string; periodicity: string; category_id: string | null }[]) {
    const series = byIndicator.get(i.id) ?? [];
    const last = series.at(-1);
    if (!last) continue;
    const cutoff = `${Number(last.period_end.slice(0, 4)) - 5}${last.period_end.slice(4)}`;
    const recent = series.filter((r) => r.period_end > cutoff);
    const value = `${fmtNumber(last.value_numeric)}${unitShort(i.unit)}`;
    const period = formatPeriod(last.period);
    const points = recent.map((r) => ({ t: midDate(r.period_start, r.period_end), v: r.value_numeric }));
    const label = `${i.name} (${i.organism}), últimos 5 años. Último dato: ${value}, ${period}.`;
    // «Hace un año» = el periodo con la misma etiqueta del año anterior (2026-11 → 2025-11; 2026-Q3 → 2025-Q3).
    const prevPeriod = `${Number(last.period.slice(0, 4)) - 1}${last.period.slice(4)}`;
    const prev = /^\d{4}/.test(last.period) ? series.find((r) => r.period === prevPeriod) : undefined;
    out.set(i.id, {
      indicatorId: i.id,
      name: i.name,
      organism: i.organism,
      categoryId: i.category_id,
      svg: renderSparkline(points, { label }),
      svgWide: renderSparkline(points, { label, width: 300, height: 56 }),
      value,
      period,
      periodicity: i.periodicity,
      unit: i.unit,
      yearAgo: prev ? { value: `${fmtNumber(prev.value_numeric)}${unitShort(i.unit)}`, period: formatPeriod(prev.period) } : null,
      trend: prev ? (Math.sign(last.value_numeric - prev.value_numeric) as 1 | 0 | -1) : null,
      points,
      provisional: isProvisional(last.data_status),
      lastEnd: last.period_end,
    });
  }
  return out;
}

/** Indicador principal de cada compromiso publicado (primero los de relación directa). */
export async function commitmentIndicatorLinks(db: D1Database): Promise<Map<string, string>> {
  const { results } = await db
    .prepare(
      `SELECT ci.commitment_id, ci.indicator_id
         FROM commitment_indicators ci
         JOIN v_public_commitments c ON c.id = ci.commitment_id
         JOIN v_public_indicators i ON i.id = ci.indicator_id
        ORDER BY ci.commitment_id, CASE ci.relation WHEN 'directa' THEN 0 ELSE 1 END, ci.indicator_id`,
    )
    .all<{ commitment_id: string; indicator_id: string }>();
  const out = new Map<string, string>();
  for (const r of results) if (!out.has(r.commitment_id)) out.set(r.commitment_id, r.indicator_id);
  return out;
}

/** Minigráfica que acompaña a cada compromiso (si tiene un indicador publicado con datos). */
export async function commitmentSparks(db: D1Database): Promise<Map<string, SparkInfo>> {
  const [sparks, links] = await Promise.all([loadIndicatorSparks(db), commitmentIndicatorLinks(db)]);
  const out = new Map<string, SparkInfo>();
  for (const [c, i] of links) {
    const s = sparks.get(i);
    if (s?.svg) out.set(c, s);
  }
  return out;
}
