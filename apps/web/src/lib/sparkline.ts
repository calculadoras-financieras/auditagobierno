// Minigráfica (sparkline) en SVG para los paneles: línea de 2 px y punto final; sin ejes.
// Solo muestra la forma de la serie oficial; el valor y el periodo se escriben siempre en texto al lado.

export interface SparkPoint {
  t: string; // fecha central del periodo (AAAA-MM-DD)
  v: number;
}

export function renderSparkline(points: SparkPoint[], opts: { width?: number; height?: number; label: string }): string {
  const W = opts.width ?? 160;
  const H = opts.height ?? 40;
  const pad = 5;
  const pts = points.filter((p) => Number.isFinite(p.v)).sort((a, b) => a.t.localeCompare(b.t));
  if (pts.length < 2) return '';
  const ts = pts.map((p) => Date.parse(`${p.t}T00:00:00Z`));
  const vs = pts.map((p) => p.v);
  const t0 = Math.min(...ts);
  const t1 = Math.max(...ts);
  let v0 = Math.min(...vs);
  let v1 = Math.max(...vs);
  if (v0 === v1) { v0 -= 1; v1 += 1; }
  const x = (t: number) => pad + ((t - t0) / (t1 - t0 || 1)) * (W - 2 * pad);
  const y = (v: number) => pad + (1 - (v - v0) / (v1 - v0)) * (H - 2 * pad);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(ts[i]!).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  const lx = x(ts.at(-1)!).toFixed(1);
  const ly = y(vs.at(-1)!).toFixed(1);
  const label = opts.label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet"><path class="spark-line" d="${d}"/><circle class="spark-end" cx="${lx}" cy="${ly}" r="3.5"/></svg>`;
}
