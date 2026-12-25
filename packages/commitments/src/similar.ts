// Preselección de promesas parecidas a un texto (alerta del BOE, del Consejo de Ministros…), por palabras y normas citadas.
// Es una ayuda para leer 10 fichas y no 438: parecerse no significa que la promesa esté afectada.
export interface PromiseRow { code: string; parties: string; text: string; quotes: string | null; criterion: string | null; norms: string | null }
export interface Similar { row: PromiseRow; score: number; words: string[]; norms: string[] }

export const PROMISES_SQL = `SELECT c.public_code AS code, c.normalized_text AS text,
  (SELECT group_concat(party_id, '+') FROM (SELECT party_id FROM commitment_parties p WHERE p.commitment_id = c.id ORDER BY party_id)) AS parties,
  (SELECT group_concat(s.quote_text, ' ') FROM statements s WHERE s.commitment_id = c.id) AS quotes,
  json_extract(m.criteria_json, '$.cumplido') AS criterion, json_extract(m.formula_json, '$.normas_afectadas') AS norms
  FROM v_public_commitments c LEFT JOIN v_public_methodologies m ON m.commitment_id = c.id ORDER BY c.public_code`;

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Palabras que aparecen en casi cualquier norma o promesa y no indican de qué trata.
const STOP = new Set(`para como este esta estos estas entre sobre desde hasta donde cuando cuyo cuya cuyos cuyas segun todos todas todo toda otro otra otros otras
  medida medidas urgente urgentes materia caracter determinada determinadas determinado determinados marco relativo relativa establece establecido establecida aprueba aprobar
  modifica modificar conforme procedimiento articulo decreto real leyes proyecto anteproyecto organica legislativo resolucion orden acuerdo secretaria estado ministerio
  gobierno espana espanol espanola espanoles nacional publica publico publicas publicos general nuevo nueva nuevos nuevas plan sistema mediante sean tenga tienen hacer
  diciembre enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre relacion correspondientes primer trimestre adoptan prorrogan prorrogada integral respuesta
  garantizar mejorar impulsar reforzar crear eliminar reducir aumentar mayor menos cada tambien solo parte años anos sido derecho declarada declaradas declarado declarados publica publiquen consta norma normas reforma legislatura vigor boe`.split(/\s+/).map(plain));

const stem = (w: string) => w.replace(/(?:es|s)$/, '').slice(0, 6);
export function words(s: string): Map<string, string> {
  const out = new Map<string, string>();
  // «Seguridad Social» es un organismo, no «seguridad» ni «política social».
  for (const w of plain(s).replace(/seguridad social/g, 'cotizacionsocial').match(/[a-z]{4,}/g) ?? []) if (!STOP.has(w) && !out.has(stem(w))) out.set(stem(w), w);
  return out;
}

/** Normas citadas («Ley 12/2023», «Real Decreto-ley 8/2024»…), en una forma única para poder compararlas. */
export function citedNorms(s: string): string[] {
  const re = /\b(ley organica|real decreto[- ]ley|real decreto legislativo|real decreto|ley)\s+(\d+\/\d{4})/g;
  return [...new Set([...plain(s).matchAll(re)].map((m) => `${m[1]!.replace('decreto ley', 'decreto-ley')} ${m[2]}`))];
}

export function similarPromises(text: string, rows: PromiseRow[], opts: { code?: string | null; max?: number } = {}): Similar[] {
  const max = Math.min(opts.max ?? 10, 10);
  const docs = rows.map((row) => ({ row, words: words(`${row.text} ${row.quotes ?? ''}`), criterion: words(row.criterion ?? ''), norms: citedNorms(`${row.text} ${row.quotes ?? ''} ${row.criterion ?? ''} ${row.norms ?? ''}`) }));
  const df = new Map<string, number>();
  for (const d of docs) for (const w of new Set([...d.words.keys(), ...d.criterion.keys()])) df.set(w, (df.get(w) ?? 0) + 1);
  const weight = (w: string) => Math.log((rows.length + 1) / (df.get(w) ?? 1));
  const target = words(text);
  const norms = citedNorms(text);
  const out: Similar[] = [];
  for (const d of docs) {
    const shared = [...target.keys()].filter((w) => d.words.has(w) || d.criterion.has(w));
    const sharedNorms = norms.filter((n) => d.norms.includes(n));
    const linked = d.row.code === opts.code;
    // Una sola palabra en común no basta, salvo que sea muy poco frecuente entre las promesas.
    const rare = shared.some((w) => (df.get(w) ?? 0) <= Math.max(3, rows.length * 0.01));
    if (!linked && !sharedNorms.length && shared.length < 2 && !rare) continue;
    out.push({ row: d.row, score: shared.reduce((s, w) => s + weight(w) * (d.words.has(w) ? 1 : 0.5), 0) + sharedNorms.length * 20 + (linked ? 100 : 0), words: shared.map((w) => target.get(w)!.replace('cotizacionsocial', 'Seguridad Social')), norms: sharedNorms });
  }
  return out.sort((a, b) => b.score - a.score || a.row.code.localeCompare(b.row.code)).slice(0, max);
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
export function renderSimilar(list: Similar[]): string {
  if (!list.length) return 'Ninguna promesa publicada se parece.';
  return list.map((s) => `${s.row.code} (${s.row.parties.toUpperCase()}) ${clip(s.row.text, 220)}\n   Cumplida si: ${clip(s.row.criterion ?? 'sin metodología publicada', 260)}\n   Coincide en: ${[...s.norms, ...s.words].join(', ') || 'enlazada por la vigilancia'}`).join('\n');
}
