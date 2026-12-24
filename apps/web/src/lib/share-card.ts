// Imágenes para compartir en redes (petición del propietario, 23-12-2026). Cada contenido de la web tiene su imagen, hecha
// aquí con texto y formas SVG a partir de los datos publicados; el navegador la convierte en PNG (components/ShareDialog).
// Reglas de todas las imágenes: dicen lo mismo a quien defiende y a quien critica; llevan fecha, fuente y total («12 de
// 329»); no usan colores ni símbolos de partido; y recuerdan que la web es independiente.
import { INDEPENDENCE_NOTICE } from '@ag/core';
import { illustrationFor } from './illustrations.ts';
import { bandColor, capital, HEADLINE_STATUSES, simpleIcon, simpleLabel, simplePlural, whoPromised } from './simple-status.ts';
import { STATUS_ORDER } from './status-style.ts';

export type Shape = 'cuadrada' | 'ancha';
const SIZE: Record<Shape, { w: number; h: number }> = { cuadrada: { w: 1080, h: 1080 }, ancha: { w: 1200, h: 630 } };
const M = 64;
const BG = '#111316', LINE = '#3a4047', TEXT = '#f3f2ee', MUTED = '#b9bbbe', ACCENT = '#a9bfd4', SERIES = '#5a9df0';
const FONT = `font-family="'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"`;

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  // Caracteres de control: romperían el SVG.
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

/** Ancho aproximado de un texto en negrita, por exceso: cada aparato usa su propia letra. */
export function textWidth(s: string, size: number, bold = true): number {
  let u = 0;
  for (const ch of s) {
    if (/[iljtfrI.,:;'|!()«»·-]/.test(ch)) u += 0.36;
    else if (ch === ' ') u += 0.29;
    else if (/[mwMW%@—…]/.test(ch)) u += 0.94;
    else if (/[A-ZÁÉÍÓÚÑÜ]/.test(ch)) u += 0.72;
    else u += 0.6;
  }
  return u * size * (bold ? 1 : 0.95);
}
export function wrap(text: string, size: number, width: number, bold = true): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size, bold) > width) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
/** El tamaño más grande con el que el texto cabe en la caja; si ni el menor cabe, recorta con «…». */
export function fit(text: string, width: number, height: number, max: number, min: number, lead = 1.22): { size: number; lines: string[] } {
  for (let size = max; size >= min; size -= 2) {
    const lines = wrap(text, size, width);
    if (lines.length * size * lead <= height && lines.every((l) => textWidth(l, size) <= width)) return { size, lines };
  }
  const all = wrap(text, min, width);
  const n = Math.max(1, Math.floor(height / (min * lead)));
  const lines = all.slice(0, n);
  if (all.length > n) lines[n - 1] = `${lines[n - 1]!.replace(/[\s,.;:]+\S*$/, '')}…`;
  return { size: min, lines };
}

/** Una sola línea: baja el tamaño hasta que quepa entera. */
export function one(text: string, width: number, max: number, min: number, bold = true): { size: number; text: string } {
  let size = max;
  while (size > min && textWidth(text, size, bold) > width) size -= 1;
  let out = text;
  while (textWidth(out, size, bold) > width && out.length > 4) out = `${out.slice(0, -2).trimEnd()}…`;
  return { size, text: out };
}
const small = (x: number, y: number, w: number, max: number, s: string, fill = MUTED) => {
  const f = one(s, w, max, 16, false);
  return t(x, y, f.size, f.text, { fill, bold: false });
};
const t = (x: number, y: number, size: number, s: string, o: { fill?: string; bold?: boolean; anchor?: 'middle' | 'end'; spacing?: number } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${o.fill ?? TEXT}"${o.bold === false ? '' : ' font-weight="700"'}${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.spacing ? ` letter-spacing="${o.spacing}"` : ''}>${esc(s)}</text>`;
const block = (x: number, y: number, f: { size: number; lines: string[] }, fill = TEXT, lead = 1.22) =>
  f.lines.map((l, i) => t(x, y + f.size + i * f.size * lead, f.size, l, { fill })).join('');
const icon = (status: string, x: number, y: number, size: number, color: string, governing = true) =>
  `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" color="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${simpleIcon(status, governing)}</g>`;
const illus = (category: string | null, x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y}) scale(${size / 120})" fill="none" stroke="#2a3037" color="#2a3037" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${illustrationFor(category)}</g>`;

export interface Foot { /** «23-12-2026» */ date: string; source: string; /** Dirección sin https:// */ link: string }

function frame(shape: Shape, alt: string, body: string, foot: Foot): string {
  const { w, h } = SIZE[shape];
  const inner = w - 2 * M;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}" ${FONT}>`
    + `<rect width="${w}" height="${h}" fill="${BG}"/>${body}`
    + `<rect x="${M}" y="${h - 132}" width="${inner}" height="2" fill="${LINE}"/>`
    + small(M, h - 98, inner, 23, `Estado a ${foot.date} · ${foot.source}`)
    + `<text x="${M}" y="${h - 52}" font-size="34" font-weight="700" fill="${TEXT}">Revisando <tspan fill="${ACCENT}">Promesas</tspan></text>`
    + t(w - M, h - 64, 20, INDEPENDENCE_NOTICE, { fill: MUTED, bold: false, anchor: 'end' })
    + t(w - M, h - 36, 20, foot.link, { fill: ACCENT, bold: false, anchor: 'end' })
    + '</svg>';
}

export interface Count { status: string; n: number }
const num = (n: number) => n.toLocaleString('es-ES', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);
const sum = (c: Count[]) => c.reduce((a, b) => a + b.n, 0);

/** Un cuadradito por promesa, en orden de estado. Antes del Gobierno, huecos (solo el borde). */
export function wall(counts: Count[], x: number, y: number, w: number, h: number, governing: boolean): string {
  const total = sum(counts);
  if (!total) return '';
  let cell = Math.floor(Math.sqrt((w * h) / total));
  while (cell > 4 && Math.ceil(total / Math.floor(w / cell)) * cell > h) cell--;
  const cols = Math.floor(w / cell);
  const g = Math.max(2, Math.round(cell * 0.18));
  const s = cell - g;
  const out: string[] = [];
  let i = 0;
  for (const st of STATUS_ORDER) {
    const n = counts.find((c) => c.status === st)?.n ?? 0;
    const hollow = st === 'no_evaluable';
    for (let k = 0; k < n; k++, i++) {
      const cx = x + (i % cols) * cell, cy = y + Math.floor(i / cols) * cell;
      out.push(hollow
        ? `<rect x="${cx + 1}" y="${cy + 1}" width="${s - 2}" height="${s - 2}" rx="3" fill="${governing ? '#2b3037' : 'none'}" stroke="#6d757f" stroke-width="2"/>`
        : `<rect x="${cx}" y="${cy}" width="${s}" height="${s}" rx="3" fill="${wallColor(st)}"/>`);
    }
  }
  return out.join('');
}
/** Colores del modo oscuro de la web (theme.css), que se distinguen sobre fondo oscuro. */
export const wallColor = (s: string) => ({
  cumplido: '#0ca30c', parcialmente_cumplido: '#8fbf3a', en_ejecucion: '#3fa7b5', sin_avances_acreditados: '#8a8d91',
  incumplido: '#e0504f', suspendido_retirado: '#ec835a', modificado: '#b7a46a',
} as Record<string, string>)[s] ?? '#7a7f86';

/** Fila de cifras grandes por estado. Siempre están las cuatro principales, aunque valgan 0. */
function tiles(counts: Count[], x: number, y: number, w: number, h: number, governing: boolean): string {
  const get = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const gap = 16, cw = (w - 3 * gap) / 4;
  return HEADLINE_STATUSES.map((s, i) => {
    const cx = x + i * (cw + gap);
    const f = one(capital(simplePlural(s, governing)), cw - 20, 30, 17);
    return `<rect x="${cx}" y="${y}" width="${cw}" height="${h}" rx="14" fill="${bandColor(s)}"/>`
      + t(cx + cw / 2, y + h * 0.56, Math.min(84, h * 0.5), num(get(s)), { fill: '#fff', anchor: 'middle' })
      + t(cx + cw / 2, y + h - 22, f.size, f.text, { fill: '#fff', anchor: 'middle' });
  }).join('');
}

/** Lo que no cabe en las cuatro cifras: a medias, retiradas, cambiadas y sin evaluar. */
function restLine(counts: Count[], governing: boolean): string {
  return counts.filter((c) => c.n > 0 && !(HEADLINE_STATUSES as string[]).includes(c.status)).map((c) => `${num(c.n)} ${simplePlural(c.status, governing)}`).join(' · ');
}

export interface ScoreInput { title: string; subtitle: string; counts: Count[]; governing: boolean; category?: string | null; foot: Foot; /** «Día 30 de 1.461 de Gobierno» */ time?: string }
/** Marcador: total, muro de cuadraditos y cifras por estado (partido, tema o todo). */
export function scoreCard(i: ScoreInput, shape: Shape = 'cuadrada'): string {
  const { w } = SIZE[shape];
  const inner = w - 2 * M;
  const alt = `${i.title}. ${i.subtitle}. ${i.governing ? i.counts.map((c) => `${c.n} ${simplePlural(c.status, true)}`).join(', ') : 'Todavía no hay Gobierno: el contador no ha empezado'}.`;
  const time = i.governing && i.time ? i.time : '';
  const pre = 'El contador empieza cuando haya Gobierno';
  let b = i.category ? illus(i.category, w - 300, shape === 'ancha' ? 20 : 30, 260) : '';
  if (shape === 'ancha') {
    const head = fit(i.title, inner, 76, 62, 34);
    b += block(M, 40, head) + small(M, 158, inner, 28, i.subtitle);
    b += i.governing
      ? wall(i.counts, M, 180, inner, 120, true) + tiles(i.counts, M, 314, inner, 130, true) + small(M, 478, inner, 22, [time, restLine(i.counts, true) && `Y además: ${restLine(i.counts, true)}`].filter(Boolean).join(' · '))
      : wall(i.counts, M, 190, inner, 200, false) + band(M, 408, inner, 70, 'no_evaluable', pre, 34, false);
    return frame(shape, alt, b, i.foot);
  }
  const head = fit(i.title, inner, 170, 92, 44);
  b += block(M, 50, head);
  const y = 50 + head.lines.length * head.size * 1.22 + 44;
  b += small(M, y, inner, 34, i.subtitle);
  const top = y + 36;
  if (i.governing) {
    const rest = restLine(i.counts, true);
    b += wall(i.counts, M, top, inner, 660 - top, true) + tiles(i.counts, M, 678, inner, 180, true);
    if (time) b += small(M, 896, inner, 28, time, TEXT);
    if (rest) b += small(M, 932, inner, 22, `Y además: ${rest}`);
  } else {
    b += wall(i.counts, M, top, inner, 760 - top, false) + band(M, 790, inner, 118, 'no_evaluable', pre, 42, false);
  }
  return frame(shape, alt, b, i.foot);
}

function band(x: number, y: number, w: number, h: number, status: string, label: string, max: number, governing = true): string {
  const ic = h * 0.56;
  const f = one(label, w - ic - 86, max, 20);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${bandColor(status)}"/>`
    + icon(status, x + 30, y + (h - ic) / 2, ic, '#fff', governing)
    + t(x + 30 + ic + 26, y + h / 2 + f.size * 0.35, f.size, f.text, { fill: '#fff' });
}

export interface PromiseInput { parties: string; text: string; status: string; governing: boolean; category: string | null; note: string; foot: Foot }
/** Una promesa: quién la hizo, qué prometió y, en grande, si se ha cumplido. */
export function promiseCard(i: PromiseInput, shape: Shape = 'cuadrada'): string {
  const { w } = SIZE[shape];
  const inner = w - 2 * M;
  const label = simpleLabel(i.status, i.governing).toUpperCase();
  const who = whoPromised(i.parties);
  const alt = `${who}: ${i.text}. Estado: ${label.toLowerCase()}. ${i.note}`;
  const wide = shape === 'ancha';
  const boxH = wide ? 200 : 420;
  const f = fit(i.text, inner, boxH, wide ? 64 : 100, wide ? 26 : 36);
  const bh = wide ? 104 : 190;
  const by = wide ? 334 : 620;
  const note = fit(i.note, inner, wide ? 30 : 68, wide ? 24 : 28, 18);
  const b = illus(i.category, w - (wide ? 250 : 330), wide ? 10 : 20, wide ? 230 : 300)
    + t(M, wide ? 84 : 112, wide ? 36 : 44, who, { fill: ACCENT })
    + block(M, wide ? 106 : 150, f)
    + band(M, by, inner, bh, i.status, label, wide ? 64 : 104, i.governing)
    + note.lines.map((l, k) => t(M, by + bh + (wide ? 34 : 48) + k * note.size * 1.3, note.size, l, { fill: MUTED, bold: false })).join('');
  return frame(shape, alt, b, i.foot);
}

export interface ListInput { party: string; status: string; items: string[]; total: number; governing: boolean; foot: Foot; time?: string }
/** «PP: 12 promesas cumplidas (de 329)» con las primeras de la lista. Siempre lleva el total. */
export function listCard(i: ListInput, shape: Shape = 'cuadrada'): string {
  const { w } = SIZE[shape];
  const inner = w - 2 * M;
  const wide = shape === 'ancha';
  const n = i.items.length;
  const label = simplePlural(i.status, i.governing);
  const head = `${i.party}: ${num(n)} ${n === 1 ? 'promesa' : 'promesas'} ${n === 1 ? simpleLabel(i.status, i.governing).toLowerCase() : label}`;
  const alt = `${head}, de ${num(i.total)}. ${i.items.slice(0, 5).join('. ')}`;
  const bh = wide ? 96 : 150;
  let b = band(M, wide ? 40 : 56, inner, bh, i.status, head, wide ? 46 : 60, i.governing);
  b += t(M, (wide ? 40 : 56) + bh + (wide ? 38 : 52), wide ? 26 : 32, [`de ${num(i.total)} promesas en total`, i.governing && i.time].filter(Boolean).join(' · '), { fill: MUTED, bold: false });
  let y = wide ? 206 : 300;
  const end = wide ? 470 : 896;
  const max = wide ? 3 : 6;
  let shown = 0;
  for (const item of i.items.slice(0, max)) {
    const f = fit(item, inner - 56, wide ? 66 : 84, wide ? 26 : 32, wide ? 22 : 26);
    const h = f.lines.length * f.size * 1.22;
    if (y + h > end - (n > shown + 1 ? 34 : 0)) break;
    b += icon(i.status, M, y + 4, 34, i.status === 'no_evaluable' ? '#9aa1a9' : wallColor(i.status), i.governing) + block(M + 56, y - 4, f);
    y += h + (wide ? 12 : 18);
    shown++;
  }
  if (n > shown) b += t(M, end + 8, 26, `y ${num(n - shown)} más en la web`, { fill: ACCENT });
  return frame(shape, alt, b, i.foot);
}

export interface DataInput { name: string; value: string; unit: string; period: string; before: { value: string; period: string } | null; points: { t: string; v: number }[]; category: string | null; startsAt: string | null; note: string; foot: Foot }
/** Un dato oficial: cifra grande, qué valía hace un año y la línea de los últimos cinco años. */
export function dataCard(i: DataInput, shape: Shape = 'cuadrada'): string {
  const { w } = SIZE[shape];
  const inner = w - 2 * M;
  const wide = shape === 'ancha';
  const alt = `${i.name}: ${i.value} ${i.unit} (${i.period}).${i.before ? ` Un año antes: ${i.before.value}.` : ''} ${i.note}`;
  const name = fit(i.name, inner, wide ? 60 : 130, wide ? 44 : 54, 26);
  const vf = fit(i.value, wide ? 520 : inner, 200, wide ? 118 : 176, 60);
  let b = illus(i.category, w - (wide ? 250 : 330), wide ? 10 : 20, wide ? 230 : 300) + block(M, wide ? 40 : 60, name);
  const vy = wide ? 110 : 60 + name.lines.length * name.size * 1.22 + 10;
  b += t(M, vy + vf.size, vf.size, i.value);
  const uy = vy + vf.size + (wide ? 40 : 52);
  b += small(M, uy, wide ? 540 : inner, wide ? 26 : 32, `${i.unit} · ${i.period}`);
  if (i.before) b += t(M, uy + (wide ? 44 : 56), wide ? 28 : 36, `Un año antes: ${i.before.value}`, { fill: ACCENT });
  const gx = wide ? 640 : M, gy = wide ? 150 : uy + 100, gw = wide ? w - M - 640 : inner, gh = (wide ? 410 : 836) - gy;
  b += line(i.points, gx, gy, gw, gh, i.startsAt);
  b += small(M, wide ? 474 : 914, inner, 24, i.note);
  return frame(shape, alt, b, i.foot);
}
function line(points: { t: string; v: number }[], x: number, y: number, w: number, h: number, startsAt: string | null): string {
  const p = [...points].sort((a, b) => a.t.localeCompare(b.t));
  if (p.length < 2 || h < 40) return '';
  const ts = p.map((q) => Date.parse(`${q.t}T00:00:00Z`));
  const [t0, t1] = [ts[0]!, ts.at(-1)!];
  const vs = p.map((q) => q.v);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (lo === hi) { lo -= 1; hi += 1; }
  const px = (a: number) => x + 8 + ((a - t0) / (t1 - t0 || 1)) * (w - 24);
  const py = (v: number) => y + 10 + (1 - (v - lo) / (hi - lo)) * (h - 20);
  const d = p.map((q, k) => `${k ? 'L' : 'M'}${px(ts[k]!).toFixed(1)},${py(q.v).toFixed(1)}`).join('');
  const g = startsAt ? Date.parse(`${startsAt}T00:00:00Z`) : NaN;
  const mark = g > t0 && g < t1 ? `<rect x="${px(g).toFixed(1)}" y="${y}" width="3" height="${h}" fill="${ACCENT}"/>${t(px(g) - 8, y + 20, 20, 'Empieza el Gobierno', { fill: ACCENT, anchor: 'end' })}` : '';
  return `<rect x="${x}" y="${y + h}" width="${w}" height="2" fill="${LINE}"/>`
    + `${mark}<path d="${d}" fill="none" stroke="${SERIES}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`
    + `<circle cx="${px(t1).toFixed(1)}" cy="${py(vs.at(-1)!).toFixed(1)}" r="11" fill="${SERIES}" stroke="${BG}" stroke-width="4"/>`
    + t(x, y + h + 30, 22, p[0]!.t.slice(0, 4), { fill: MUTED, bold: false }) + t(x + w, y + h + 30, 22, p.at(-1)!.t.slice(0, 4), { fill: MUTED, bold: false, anchor: 'end' });
}

export interface NewsInput { kicker: string; headline: string; day: string; source: string; foot: Foot }
export function newsCard(i: NewsInput, shape: Shape = 'cuadrada'): string {
  const { w } = SIZE[shape];
  const wide = shape === 'ancha';
  const inner = w - 2 * M;
  const f = fit(i.headline, inner, wide ? 270 : 560, wide ? 60 : 84, 32);
  const b = `<rect x="${M}" y="${wide ? 56 : 80}" width="10" height="${wide ? 44 : 56}" fill="${ACCENT}"/>`
    + t(M + 28, wide ? 92 : 124, wide ? 34 : 42, i.kicker, { fill: ACCENT })
    + block(M, wide ? 130 : 200, f)
    + small(M, wide ? 460 : 880, inner, wide ? 26 : 32, `${i.day} · Fuente: ${i.source}`);
  return frame(shape, `${i.headline} (${i.day}, ${i.source})`, b, i.foot);
}
