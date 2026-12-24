// «Promesas con fecha o cifra» de la portada (decisión M-042): la misma regla fija para todos los partidos, sin elegir a mano.
// Se lee el texto de cada promesa. Cuenta un plazo («en 48 horas», «en los primeros cien días», «hasta 2030», «al final de la
// legislatura») o una cantidad prometida (porcentaje, euros o millones). No cuentan las cifras de contexto: edades, años
// pasados («la crisis de 2021»), número de carreteras o puertos que ya existen, etc.
// Orden: primero los plazos, del más corto al más largo; después las cantidades, por el código de la ficha. Una por tema en
// cada partido, para que no se repita el mismo asunto.

export interface Figure { /** Texto grande de la tarjeta */ big: string; /** Días del plazo; null si es una cantidad */ days: number | null }

const WORDS: Record<string, number> = {
  un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, cien: 100,
};
const N = `(\\d+|${Object.keys(WORDS).join('|')})`;
const UNIT_DAYS: Record<string, number> = { hora: 1 / 24, día: 1, mes: 30, año: 365 };
const SPAN = new RegExp(`(?<![\\p{L}])(?:en|antes de) (?:los |las )?(?:primeros |primeras )?(?:menos de |un máximo de |un plazo de )?${N} (hora|día|mes|año)(?:e?s)?(?![\\p{L}])(?! anteriores)`, 'iu');
const YEAR = /(?<!\p{L})(hasta|antes de) (20\d\d)(?!\d)/iu;
const TERM = /(?<!\p{L})(?:al final de|al terminar) la legislatura/iu;
const FROM_TO = /(?<!\p{L})del (\d+(?:,\d+)?) % al (\d+(?:,\d+)?) %/iu;
const PERCENT = /(?<![\d.,])(\d+(?:,\d+)?) %/u;
const EUROS = /(?<![\p{L}\d.])(cero|\d[\d.]*) euros/iu;
const MILLIONS = /(?<![\p{L}\d.])(un|\d[\d.]*) mill(?:ón|ones)(?!\p{L})/iu;

const plural = (unit: string, n: number) => (n === 1 ? unit : unit === 'mes' ? 'meses' : `${unit}s`);

export function figureOf(text: string): Figure | null {
  const span = SPAN.exec(text);
  if (span) {
    const n = WORDS[span[1]!.toLowerCase()] ?? Number(span[1]);
    const unit = span[2]!.toLowerCase();
    return { big: `${n} ${plural(unit, n)}`, days: n * UNIT_DAYS[unit]! };
  }
  if (TERM.test(text)) return { big: 'Esta legislatura', days: 4 * 365 };
  const year = YEAR.exec(text);
  if (year) return { big: `${year[1]![0]!.toUpperCase()}${year[1]!.slice(1).toLowerCase()} ${year[2]}`, days: 10_000 + Number(year[2]) };
  const range = FROM_TO.exec(text);
  if (range) return { big: `Del ${range[1]} % al ${range[2]} %`, days: null };
  const pct = PERCENT.exec(text);
  const eur = EUROS.exec(text);
  const mil = MILLIONS.exec(text);
  const first = [pct, eur, mil].filter((m) => m !== null).sort((a, b) => a.index - b.index)[0];
  if (!first) return null;
  if (first === pct) return { big: `${pct[1]} %`, days: null };
  if (first === eur) return { big: `${eur[1]!.toLowerCase() === 'cero' ? '0' : eur[1]} €`, days: null };
  return { big: mil![1]!.toLowerCase() === 'un' ? '1 millón' : `${mil![1]} millones`, days: null };
}

export interface Featured<T> { item: T; party: string; figure: Figure }

/** Las primeras de cada partido, alternadas (PP, Vox, PP, Vox…). Las promesas compartidas cuentan una sola vez. */
export function featured<T extends { public_code: string; normalized_text: string; category_id: string }>(byParty: { party: string; items: T[] }[], each = 3): Featured<T>[] {
  const seen = new Set<string>();
  const lists = byParty.map(({ party, items }) => items
    .flatMap((item) => { const figure = figureOf(item.normalized_text); return figure ? [{ item, party, figure }] : []; })
    .sort((a, b) => (a.figure.days ?? Infinity) === (b.figure.days ?? Infinity)
      ? a.item.public_code.localeCompare(b.item.public_code)
      : (a.figure.days ?? Infinity) - (b.figure.days ?? Infinity)));
  const picked = lists.map((l) => {
    const topics = new Set<string>();
    const out: Featured<T>[] = [];
    for (const f of l) {
      if (out.length === each) break;
      if (seen.has(f.item.public_code) || topics.has(f.item.category_id)) continue;
      seen.add(f.item.public_code);
      topics.add(f.item.category_id);
      out.push(f);
    }
    return out;
  });
  return Array.from({ length: each }, (_, i) => picked.flatMap((l) => (l[i] ? [l[i]!] : []))).flat();
}
