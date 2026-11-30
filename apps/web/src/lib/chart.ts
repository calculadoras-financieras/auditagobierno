// Gráfica de líneas en SVG generada en el servidor (se ve sin JavaScript).
// Especificación (guía de visualización del proyecto): línea de 2 px, punto final de 8 px con anillo de 2 px
// del color de fondo, rejilla de 1 px recesiva, un solo eje Y, etiqueta directa solo en el último valor,
// leyenda solo con 2 o más series, colores por organismo (no por partido). Los textos nunca llevan el color de la serie.

export interface ChartPoint {
  /** Fecha central del periodo (AAAA-MM-DD) para situarlo en el eje temporal. */
  date: string;
  period: string;
  value: number | null;
  /** true si el organismo lo marca como provisional, avance o estimado. */
  provisional: boolean;
  /** Inicio y fin del periodo (para el recuadro de lectura con series de distinta frecuencia). */
  periodStart?: string;
  periodEnd?: string;
}

export interface ChartSeries {
  key: string; // 'series-1' | 'series-2' (clase CSS del color)
  label: string;
  points: ChartPoint[];
}

export interface ChartOptions {
  title: string;
  unit: string;
  /** Línea vertical opcional (p. ej. toma de posesión verificada en el BOE). */
  marker?: { date: string; label: string } | undefined;
  width?: number;
  height?: number;
}

const W = 720;
const H = 320;
const M_WIDE = { top: 16, right: 84, bottom: 32, left: 52 };
/** Versión estrecha (móvil): menos margen; el recorte de rótulos se ajusta abajo. */
const M_NARROW = { top: 16, right: 64, bottom: 32, left: 44 };

export const fmtNumber = (v: number, maxDecimals = 2) =>
  new Intl.NumberFormat('es-ES', { maximumFractionDigits: maxDecimals, minimumFractionDigits: 0 }).format(v);

const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const toTime = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** Punto medio de un periodo, para colocar meses y trimestres en el mismo eje temporal. */
export function midDate(start: string, end: string): string {
  const t = (toTime(start) + toTime(end)) / 2;
  return new Date(t).toISOString().slice(0, 10);
}

/** Marcas "limpias" del eje Y (1, 2, 2,5, 5 × 10^n). */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) {
    const pad = Math.abs(min) || 1;
    min -= pad;
    max += pad;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  // El rango de marcas siempre contiene todos los datos (ningún punto fuera del eje).
  const start = Math.floor(min / step);
  const end = Math.ceil(max / step);
  const ticks: number[] = [];
  for (let k = start; k <= end && ticks.length < 25; k++) ticks.push(Number((k * step).toFixed(10)));
  return ticks;
}

export interface RenderedChart {
  svg: string;
  /** Datos para la capa interactiva (tooltip). */
  hover: { x: number; date: string; rows: { key: string; label: string; period: string; value: string }[] }[];
  /** Filas de la tabla de datos: una por fecha exacta. */
  table: { x: number; date: string; rows: { key: string; label: string; period: string; value: string }[] }[];
  empty: boolean;
}

export function renderLineChart(series: ChartSeries[], opts: ChartOptions): RenderedChart {
  const width = opts.width ?? W;
  const height = opts.height ?? H;
  const M = width < 500 ? M_NARROW : M_WIDE;
  const all = series.flatMap((s) => s.points.filter((p) => p.value !== null));
  if (all.length === 0) return { svg: '', hover: [], table: [], empty: true };

  const t0 = Math.min(...all.map((p) => toTime(p.date)));
  const t1 = Math.max(...all.map((p) => toTime(p.date)));
  const values = all.map((p) => p.value as number);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const y0 = ticks[0]!;
  const y1 = ticks.at(-1)!;
  const iw = width - M.left - M.right;
  const ih = height - M.top - M.bottom;
  const x = (iso: string) => M.left + (t1 === t0 ? iw / 2 : ((toTime(iso) - t0) / (t1 - t0)) * iw);
  const y = (v: number) => M.top + ih - ((v - y0) / (y1 - y0)) * ih;
  const unitShort = opts.unit.startsWith('%') ? ' %' : '';

  const parts: string[] = [];
  // Rejilla y eje Y
  for (const t of ticks) {
    const yy = y(t).toFixed(1);
    parts.push(`<line class="grid${t === 0 ? ' zero' : ''}" x1="${M.left}" x2="${width - M.right}" y1="${yy}" y2="${yy}"/>`);
    parts.push(`<text class="tick" x="${M.left - 8}" y="${yy}" text-anchor="end" dominant-baseline="middle">${esc(fmtNumber(t))}</text>`);
  }
  // Eje X: un rótulo por año
  const firstYear = new Date(t0).getUTCFullYear();
  const lastYear = new Date(t1).getUTCFullYear();
  // Un rótulo de año cada ~44 px como mínimo, para que nunca se solapen.
  const yearStep = Math.max(1, Math.ceil(((lastYear - firstYear + 1) * 44) / iw));
  for (let yr = firstYear; yr <= lastYear; yr += yearStep) {
    const iso = `${yr}-01-01`;
    if (toTime(iso) < t0 || toTime(iso) > t1) continue;
    const xx = x(iso).toFixed(1);
    parts.push(`<line class="axis" x1="${xx}" x2="${xx}" y1="${M.top + ih}" y2="${M.top + ih + 4}"/>`);
    parts.push(`<text class="tick" x="${xx}" y="${M.top + ih + 18}" text-anchor="middle">${yr}</text>`);
  }
  parts.push(`<line class="axis" x1="${M.left}" x2="${width - M.right}" y1="${M.top + ih}" y2="${M.top + ih}"/>`);

  // Marcador vertical (solo con fecha oficial verificada)
  if (opts.marker && toTime(opts.marker.date) >= t0 && toTime(opts.marker.date) <= t1) {
    const xx = x(opts.marker.date).toFixed(1);
    parts.push(`<line class="marker" x1="${xx}" x2="${xx}" y1="${M.top}" y2="${M.top + ih}"/>`);
    parts.push(`<text class="marker-label" x="${xx}" y="${M.top - 4}" text-anchor="middle">${esc(opts.marker.label)}</text>`);
  }

  // Etiquetas finales: si dos quedarían a menos de 16 px en vertical, no se apilan ni se desplazan
  // (se separarían de su línea); se omiten y el valor queda en la leyenda, el recuadro y la tabla.
  const endYs = series
    .map((s) => s.points.filter((p) => p.value !== null).sort((a, b) => toTime(a.date) - toTime(b.date)).at(-1))
    .filter((p): p is ChartPoint => p !== undefined)
    .map((p) => y(p.value!))
    .sort((a, b) => a - b);
  const endLabels = endYs.every((v, i) => i === 0 || v - endYs[i - 1]! >= 16);

  // Series
  for (const s of series) {
    const pts = s.points.filter((p) => p.value !== null).sort((a, b) => toTime(a.date) - toTime(b.date));
    if (pts.length === 0) continue;
    // Línea continua; se corta si falta un periodo intermedio del organismo (no se interpola).
    let d = '';
    let prev: ChartPoint | null = null;
    const allSorted = [...s.points].sort((a, b) => toTime(a.date) - toTime(b.date));
    for (const p of allSorted) {
      if (p.value === null) {
        prev = null;
        continue;
      }
      d += `${prev ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`;
      prev = p;
    }
    parts.push(`<path class="line ${s.key}" d="${d}"/>`);
    // Datos provisionales: marcador hueco (además se indican en la tabla)
    for (const p of pts.filter((q) => q.provisional)) {
      parts.push(`<circle class="prov ${s.key}" cx="${x(p.date).toFixed(1)}" cy="${y(p.value!).toFixed(1)}" r="4"/>`);
    }
    const last = pts.at(-1)!;
    const lx = x(last.date);
    const ly = y(last.value!);
    parts.push(`<circle class="end ${s.key}${last.provisional ? ' is-prov' : ''}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4"/>`);
    if (endLabels) {
      parts.push(`<text class="end-label" x="${(lx + 10).toFixed(1)}" y="${ly.toFixed(1)}" dominant-baseline="middle">${esc(fmtNumber(last.value!))}${unitShort}</text>`);
    }
  }

  // Tabla: una fila por fecha exacta (sin repetir ni inventar valores).
  const row = (s: ChartSeries, p: ChartPoint) => ({
    key: s.key, label: s.label, period: p.period, value: `${fmtNumber(p.value!)}${unitShort}${p.provisional ? ' (provisional)' : ''}`,
  });
  const byDate = new Map<string, RenderedChart['hover'][number]>();
  for (const s of series) {
    for (const p of s.points) {
      if (p.value === null) continue;
      const e = byDate.get(p.date) ?? { x: Number(x(p.date).toFixed(1)), date: p.date, rows: [] };
      e.rows.push(row(s, p));
      byDate.set(p.date, e);
    }
  }
  const table = [...byDate.values()].sort((a, b) => a.x - b.x);

  // Recuadro de lectura: en cada fecha, TODAS las series, cada una con el dato del periodo que cubre esa fecha
  // (p. ej. en junio, el dato mensual de junio y el trimestral del 2.º trimestre).
  const covering = (s: ChartSeries, date: string) =>
    s.points.find((p) => p.value !== null && p.periodStart !== undefined && p.periodEnd !== undefined && p.periodStart <= date && date <= p.periodEnd);
  const hover = table.map((e) => ({
    ...e,
    rows: series
      .map((s) => e.rows.find((r) => r.key === s.key) ?? (() => { const p = covering(s, e.date); return p ? row(s, p) : null; })())
      .filter((r): r is NonNullable<typeof r> => r !== null),
  }));

  const desc = series
    .map((s) => {
      const pts = s.points.filter((p) => p.value !== null);
      const last = pts.at(-1);
      return last ? `${s.label}: ${pts.length} datos, último ${last.period} = ${fmtNumber(last.value!)}${unitShort}` : '';
    })
    .filter(Boolean)
    .join('. ');

  const svg = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(opts.title)}. ${esc(desc)}" preserveAspectRatio="xMidYMid meet">
<line class="crosshair" x1="0" x2="0" y1="${M.top}" y2="${M.top + ih}" visibility="hidden"/>
${parts.join('\n')}
<rect class="hit" x="${M.left}" y="${M.top}" width="${iw}" height="${ih}" fill="transparent"/>
</svg>`;
  return { svg, hover, table, empty: false };
}
