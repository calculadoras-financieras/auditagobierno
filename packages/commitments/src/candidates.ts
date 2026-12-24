// Fase 13 — Buscador de candidatos SOLO CON REGLAS (sin inteligencia artificial; decisión M-018 del propietario).
// Lee el texto de un documento por páginas, lo divide en medidas y frases, y clasifica cada frase con reglas fijas
// según la metodología (docs/04-metodologia.md §2 y M-014). El resultado son CANDIDATOS: nunca se publican; una persona
// los revisa uno a uno. La «confianza» es una puntuación determinista de las reglas, no una probabilidad.
import { insertSql } from '@ag/indicators/sql';

export type CandidateKind = 'promesa_explicita' | 'compromiso_condicionado' | 'intencion_politica';

export interface PageText {
  page: number; // número de página del PDF (1 = primera)
  text: string;
}

export interface RuleCandidate {
  page: number;
  measure: string | null; // número de medida del programa, si lo tiene
  quote: string; // frase literal (normalizada solo en espacios y guiones de fin de línea)
  kind: CandidateKind;
  is_commitment: boolean; // false para intenciones (no generan compromiso según la metodología)
  confidence: number;
  rationale: string;
  quantitative_target: string | null;
  deadline_text: string | null;
  condition_text: string | null;
  category_id: string | null;
  possible_duplicate_of: string | null; // código del compromiso ya registrado que se le parece
}

export interface ExistingCommitment {
  code: string;
  party: string;
  quotes: string[];
}

// ---------------------------------------------------------------------------------------------- texto

/** Divide el texto extraído (pdftotext, con salto de página \f) en páginas numeradas desde 1. */
export function splitPages(raw: string): PageText[] {
  return raw.split('\f').map((text, i) => ({ page: i + 1, text })).filter((p) => p.text.trim().length > 0);
}

/** Une palabras partidas al final de línea («AC-\nTÚA» → «ACTÚA») y normaliza los espacios. */
export function cleanText(s: string): string {
  return s
    .replace(/(\p{L})-\s*\n\s*(\p{L})/gu, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

// «30 TÍTULO EN MAYÚSCULAS…» (estilo PP) o «9. Texto…» (estilo VOX). Un número suelto (pie de página) no cuenta.
const MEASURE_START = /^(\d{1,3})(?:\. (?=[A-ZÁÉÍÓÚÑÜ¿¡«"‘(])| (?=[A-ZÁÉÍÓÚÑÜ‘'"«(]))/;

/** Fragmentos de una página: medidas numeradas (estilo «30 TÍTULO…»), viñetas («•») o párrafos. */
export function fragments(page: PageText): { measure: string | null; text: string }[] {
  const out: { measure: string | null; text: string }[] = [];
  let cur: { measure: string | null; lines: string[] } | null = null;
  const flush = () => {
    if (cur && cur.lines.join(' ').trim()) out.push({ measure: cur.measure, text: cleanText(cur.lines.join('\n')) });
    cur = null;
  };
  for (const line of page.text.split('\n')) {
    const t = line.trim();
    const m = MEASURE_START.exec(t);
    if (m) {
      flush();
      cur = { measure: m[1]!, lines: [t.slice(m[0].length)] };
    } else if (t.startsWith('•')) {
      flush();
      cur = { measure: null, lines: [t.slice(1)] };
    } else if (!t) {
      if (cur && cur.measure === null) flush();
    } else {
      (cur ??= { measure: null, lines: [] }).lines.push(line);
    }
  }
  flush();
  return out;
}

/** Frases de un fragmento (corta tras . ; : ! ? seguidos de mayúscula o comillas). */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.;!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡«"‘])/u)
    .map((s) => s.trim())
    .filter((s) => s.length >= 15);
}

// ---------------------------------------------------------------------------------------------- reglas

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Verbos que expresan intención o deseo, no un compromiso verificable (metodología §2: «no es compromiso»). */
const INTENTION_STEMS = [
  'impuls', 'promov', 'foment', 'estudi', 'apost', 'trabaj', 'favorec', 'potenci', 'analiz', 'valor', 'procur', 'intent',
  'busc', 'defend', 'segu', 'quer', 'ser', 'apoy', 'respald', 'promocion', 'incentiv', 'estimul', 'avanz', 'propici', 'explor',
];
const isIntentionVerb = (v: string) => INTENTION_STEMS.some((s) => v.startsWith(s));
/** Verbos de acción genérica: pueden ser compromiso, pero suelen ser poco verificables (puntúan menos). */
const GENERIC_STEMS = ['reforz', 'fortalec', 'mejor', 'facilit', 'agiliz', 'moderniz', 'intensific', 'aceler', 'simplific', 'proteg', 'actu', 'adapt', 'revis'];
const isGenericVerb = (v: string) => GENERIC_STEMS.some((s) => v.startsWith(s));

const FIRST_PLURAL_FUTURE = /\b([a-zñ]+(?:aremos|eremos|iremos))\b/g;
const IMPERSONAL_FUTURE = /\bse ([a-zñ]+(?:ara|era|ira|aran|eran|iran))\b/g; // «se garantizará», «se llevarán»
const COMMIT_PHRASE = /\b(nos comprometemos a|vamos a [a-z]+(?:ar|er|ir)\b|garantizamos que)/;
const NOMINAL_MEASURE = /^(plan (?:para|de|nacional)|repatriacion|mano dura|tolerancia cero|acceso preferente|aprobacion|derogacion|creacion|supresion|eliminacion|reduccion|rebaja|bajada|fin a|fin de|prohibicion|implantacion|elaboracion|construccion|recuperacion|ampliacion|devolucion|exencion|deflactacion|cierre|expulsion|endurecimiento|ilegalizacion|blindaje|reforma de|modificacion de|plan nacional|ley de|ley organica)\b/;
const NOMINAL_INTENTION = /^(impulso|fomento|promocion|refuerzo|apoyo|superacion|defensa|mejora|potenciacion|proteccion de|reconocimiento)\b/;
const INFINITIVE_START = /^([a-zñ]+(?:ar|er|ir))\b/;
/** Verbos de frases descriptivas («es», «ha subido», «puede»…): una frase así no es una medida enunciada. */
const DESCRIPTIVE = /\b(es|son|fue|fueron|ha|han|hay|habia|esta|estan|era|eran|puede|pueden|tiene|tienen|supone|suponen|representa|necesita|sufre|sufren|llevan?)\b/;
const CONDITION = /^(si |en caso de que |siempre que |cuando )|, (si|siempre que|en caso de que) /;

const NUMBER_TARGET = /(\b\d[\d.,]*\s?(%|por ciento|euros|€|millones?(?: de [a-záéíóúñ]+)?|mil(?: [a-záéíóúñ]+)?|plazas|viviendas|años|días|meses|puntos)|\bun millón de [a-záéíóúñ]+|\b(cero|0) euros)/i;
const DEADLINE = /(en (?:los )?(?:primeros )?\d+ (?:días|meses|años|horas)|en menos de \d+ (?:días|meses|años|horas)|antes de (?:\d{4}|que (?:acabe|termine) la legislatura|(?:el )?final de la legislatura)|en (?:esta|la próxima|la primera|toda la) legislatura|(?:en|para|hasta) (?:el (?:año )?)?20\d\d|cada año|de inmediato|inmediatamente|en el primer (?:año|consejo de ministros|periodo de sesiones))/i;
const NORM = /\b(ley|leyes|real decreto|reglamento|derog|reforma(?:remos|r)? (?:la|el) |codigo penal|constitucion)/;

export function classify(sentence: string, fragmentStart = false): { kind: CandidateKind; is_commitment: boolean; confidence: number; rationale: string } | null {
  const f = fold(sentence);
  const firsts = [...f.matchAll(FIRST_PLURAL_FUTURE)].map((m) => m[1]!);
  const impersonal = [...f.matchAll(IMPERSONAL_FUTURE)].map((m) => m[1]!);
  const committing = [...firsts, ...impersonal].filter((v) => !isIntentionVerb(v));
  const intending = [...firsts, ...impersonal].filter(isIntentionVerb);
  const phrase = COMMIT_PHRASE.exec(f)?.[1];
  const head = f.replace(/^[\s"'«‘(]+/, '');
  const nominal = fragmentStart && NOMINAL_MEASURE.exec(head)?.[1];
  const nominalIntention = fragmentStart && NOMINAL_INTENTION.exec(head)?.[1];
  const infinitive = fragmentStart && !nominal && !nominalIntention ? INFINITIVE_START.exec(head)?.[1] : undefined;
  const infinitiveCommits = infinitive && !isIntentionVerb(infinitive);

  let kind: CandidateKind;
  let base: number;
  let why: string;
  if (committing.length || phrase) {
    kind = CONDITION.test(f) ? 'compromiso_condicionado' : 'promesa_explicita';
    const specific = committing.find((v) => !isGenericVerb(v));
    base = specific || phrase ? 0.6 : 0.45;
    why = specific || phrase ? `verbo de compromiso: «${specific ?? phrase}»` : `verbo genérico, poco verificable: «${committing[0]}»`;
  } else if (nominal) {
    kind = CONDITION.test(f) ? 'compromiso_condicionado' : 'promesa_explicita';
    base = 0.45;
    why = `medida enunciada como sustantivo: «${nominal}» (M-014)`;
  } else if (infinitiveCommits) {
    kind = CONDITION.test(f) ? 'compromiso_condicionado' : 'promesa_explicita';
    base = 0.4;
    why = `medida enunciada en infinitivo: «${infinitive}»`;
  } else if (fragmentStart && !intending.length && !nominalIntention && !DESCRIPTIVE.test(f) && (NUMBER_TARGET.test(sentence) || DEADLINE.test(sentence))) {
    kind = CONDITION.test(f) ? 'compromiso_condicionado' : 'promesa_explicita';
    base = 0.35;
    why = 'medida enunciada sin verbo, con cifra o plazo';
  } else if (intending.length || nominalIntention || (infinitive && !infinitiveCommits)) {
    return { kind: 'intencion_politica', is_commitment: false, confidence: 0.3, rationale: `intención, no compromiso: «${intending[0] ?? nominalIntention ?? infinitive}»` };
  } else {
    return null;
  }
  const boosts: string[] = [];
  let c = base;
  if (NUMBER_TARGET.test(sentence)) { c += 0.15; boosts.push('cifra'); }
  if (DEADLINE.test(sentence)) { c += 0.1; boosts.push('plazo'); }
  if (NORM.test(f)) { c += 0.1; boosts.push('norma'); }
  return { kind, is_commitment: true, confidence: Math.min(0.95, Number(c.toFixed(2))), rationale: boosts.length ? `${why}; con ${boosts.join(', ')}` : why };
}

// ---------------------------------------------------------------------------------------------- datos de la frase

export const extractTarget = (s: string) => NUMBER_TARGET.exec(s)?.[0]?.trim() ?? null;
export const extractDeadline = (s: string) => DEADLINE.exec(s)?.[0]?.trim() ?? null;
export function extractCondition(s: string): string | null {
  const m = /(?:^|, )((?:si|siempre que|en caso de que) [^,.;]+)/i.exec(s);
  return m?.[1]?.trim() ?? null;
}

/** Área probable por palabras clave (la decide siempre una persona). */
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  vivienda: ['vivienda', 'alquiler', 'okupa', 'ocupacion', 'hipoteca', 'suelo'],
  pensiones: ['pension', 'jubilacion', 'jubilad'],
  fiscalidad: ['irpf', 'iva', 'impuesto', 'tributa', 'fiscal', 'deduccion', 'cotizacion', 'tasa '],
  economia: ['deuda', 'deficit', 'gasto publico', 'crecimiento', 'inflacion', 'presupuesto'],
  empleo: ['empleo', 'paro', 'autonomo', 'trabajador', 'salario', 'smi', 'contrato'],
  inmigracion: ['inmigra', 'extranjer', 'regulariza', 'frontera', 'retorno', 'asilo'],
  sanidad: ['sanidad', 'sanitari', 'listas de espera', 'hospital', 'medic', 'salud'],
  educacion: ['educacion', 'escuela', 'colegio', 'universidad', 'alumno', 'profesor', 'beca'],
  seguridad: ['policia', 'guardia civil', 'delincuen', 'prision', 'seguridad ciudadana', 'agentes'],
  justicia: ['juez', 'jueces', 'fiscal general', 'justicia', 'amnistia', 'codigo penal', 'tribunal'],
  energia: ['energia', 'nuclear', 'electric', 'luz', 'gas', 'renovable'],
  'familia-natalidad': ['familia', 'natalidad', 'hijo', 'maternidad', 'paternidad', 'crianza'],
  defensa: ['defensa', 'fuerzas armadas', 'ejercito', 'militar', 'otan'],
  'medio-ambiente': ['medio ambiente', 'clima', 'agua', 'incendio', 'forestal', 'emision'],
  transporte: ['transporte', 'tren', 'carretera', 'ferrocarril', 'aeropuerto', 'infraestructura'],
  agricultura: ['agricultor', 'agrari', 'ganader', 'pesca', 'campo', 'regadio'],
  industria: ['industria', 'reindustrializa', 'fabrica', 'manufactur'],
  'administracion-publica': ['administracion', 'funcionari', 'burocracia', 'ministerio', 'organismo'],
  'servicios-sociales': ['dependencia', 'discapacidad', 'ayudas sociales', 'prestacion', 'pobreza'],
  'ciencia-tecnologia': ['investigacion', 'ciencia', 'innovacion', 'tecnolog', 'digital', 'inteligencia artificial'],
  cultura: ['cultura', 'patrimonio', 'deporte', 'toros', 'tauromaquia'],
  igualdad: ['igualdad', 'violencia de genero', 'genero', 'mujer'],
  'politica-territorial': ['comunidades autonomas', 'autonomic', 'financiacion autonomica', 'despoblacion'],
  'union-europea': ['union europea', 'bruselas', 'europe'],
  'politica-exterior': ['exterior', 'diplomac', 'embajada', 'marruecos', 'iberoamerica'],
};

export function guessCategory(s: string): string | null {
  const f = fold(s);
  let best: string | null = null;
  let bestN = 0;
  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
    const n = words.filter((w) => f.includes(w)).length;
    if (n > bestN) { best = cat; bestN = n; }
  }
  return best;
}

// ---------------------------------------------------------------------------------------------- duplicados

const tokens = (s: string) => new Set(fold(s).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter((w) => w.length > 3));

/** Compromiso ya registrado del mismo partido que se parece a la frase (contenido o ≥ 50 % de palabras en común). */
export function findDuplicate(quote: string, party: string, existing: ExistingCommitment[]): string | null {
  const q = fold(quote).replace(/\s+/g, ' ');
  const qt = tokens(quote);
  for (const c of existing.filter((e) => e.party === party)) {
    for (const ex of c.quotes) {
      const e = fold(ex).replace(/\s+/g, ' ').replace(/[.»«"]/g, '');
      const qn = q.replace(/[.»«"]/g, '');
      if ((e.length > 20 && qn.includes(e)) || (qn.length > 25 && e.includes(qn))) return c.code;
      const et = tokens(ex);
      const inter = [...qt].filter((w) => et.has(w)).length;
      const union = new Set([...qt, ...et]).size;
      if (union > 0 && inter / union >= 0.5) return c.code;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------------------------- conjunto

export function detectCandidates(pages: PageText[], opts: { party: string; existing: ExistingCommitment[] }): RuleCandidate[] {
  const out: RuleCandidate[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    for (const frag of fragments(page)) {
      sentences(frag.text).forEach((sentence) => {
        // Índices del documento («… - Pág. 12 1.2 … - Pág. 14 …»): no son medidas.
        if ((sentence.match(/P[áa]g\.\s*\d/g) ?? []).length >= 2) return;
        const quote = sentence.length > 600 ? `${sentence.slice(0, 597)}…` : sentence;
        const key = fold(quote);
        if (seen.has(key)) return; // la misma frase repetida en el documento cuenta una vez
        // Las medidas en sustantivo o infinitivo pueden empezar cualquier frase (estilo VOX: varias medidas seguidas).
        const c = classify(sentence, true);
        if (!c) return;
        seen.add(key);
        out.push({
          page: page.page,
          measure: frag.measure,
          quote,
          ...c,
          quantitative_target: c.is_commitment ? extractTarget(sentence) : null,
          deadline_text: c.is_commitment ? extractDeadline(sentence) : null,
          condition_text: c.kind === 'compromiso_condicionado' ? extractCondition(sentence) : null,
          category_id: guessCategory(`${sentence} ${frag.text.slice(0, 200)}`),
          possible_duplicate_of: findDuplicate(quote, opts.party, opts.existing),
        });
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------- base de datos (Fase 14)


/**
 * Sentencia para guardar un candidato como «pendiente» (INSERT OR IGNORE: cargar dos veces no duplica).
 * El posible duplicado solo se enlaza si ese compromiso existe en la base de datos.
 */
export function candidateInsertSql(id: string, c: RuleCandidate, opts: { party: string; evidenceId: string }): string {
  const row = insertSql('candidates', {
    id,
    proposed_kind: c.kind,
    quote_text: c.quote,
    party_id: opts.party,
    context: c.measure ? `Medida ${c.measure}` : null,
    quantitative_target: c.quantitative_target,
    deadline_text: c.deadline_text,
    condition_text: c.condition_text,
    category_id: c.category_id,
    confidence: c.confidence,
    rationale: c.rationale,
    extracted_by: 'regla',
    evidence_id: opts.evidenceId,
    page_number: c.page,
    measure: c.measure,
  }).replace(/^INSERT INTO/, 'INSERT OR IGNORE INTO');
  if (!c.possible_duplicate_of) return row;
  const dup = c.possible_duplicate_of.toLowerCase();
  return `${row}\nUPDATE candidates SET possible_duplicate_of = (SELECT id FROM commitments WHERE id = '${dup.replace(/[^a-z0-9-]/g, '')}') WHERE id = '${id.replace(/[^a-z0-9-]/g, '')}' AND status = 'pendiente';`;
}

// ---------------------------------------------------------------------------------------------- repeticiones (Fase 14)

const STOP_WORDS = new Set(
  'para como esta este estos estas sobre entre desde hasta todos todas cada mas menos tambien porque cuando donde sera seran haremos nuestro nuestra nuestros nuestras sus los las del una unos unas que con por espana espanoles'.split(' '),
);
/** Palabras significativas, recortadas a 6 letras para igualar variantes («garantizaremos» / «garantizar»). */
export const meaningfulWords = (s: string) =>
  new Set((fold(s).match(/[a-z0-9ñ]+/g) ?? []).filter((w) => w.length > 3 && !STOP_WORDS.has(w)).map((w) => w.slice(0, 6)));
const numbersIn = (s: string) => new Set(s.match(/\d+(?:[.,]\d+)?/g) ?? []);

/**
 * ¿Es la misma promesa repetida? Regla estricta y determinista: al menos 5 palabras significativas cada una, ≥ 50 % de
 * palabras en común (sobre el total) y ≥ 80 % de la frase más corta contenida en la otra; y, si las dos tienen cifras,
 * alguna cifra en común. Se comprobó con los programas de 2026: no agrupa medidas distintas que se parecen.
 */
export function sameRepeatedPromise(a: string, b: string): boolean {
  const wa = meaningfulWords(a);
  const wb = meaningfulWords(b);
  if (wa.size < 5 || wb.size < 5) return false;
  const inter = [...wa].filter((w) => wb.has(w)).length;
  if (inter / new Set([...wa, ...wb]).size < 0.5 || inter / Math.min(wa.size, wb.size) < 0.8) return false;
  const na = numbersIn(a);
  const nb = numbersIn(b);
  return !(na.size && nb.size && ![...na].some((n) => nb.has(n)));
}

/**
 * Enlaces de repetición entre medidas DISTINTAS del mismo partido: para cada grupo de frases que son la misma promesa,
 * todas apuntan a la de mayor puntuación (la principal). Se calcula una vez, al cargar los candidatos.
 */
export function repeatLinks(rows: { id: string; party: string; key: string; quote: string; confidence: number; isCommitment: boolean }[]): Map<string, string> {
  const parent = new Map(rows.map((r) => [r.id, r.id]));
  const find = (k: string): string => { const p = parent.get(k)!; if (p === k) return k; const root = find(p); parent.set(k, root); return root; };
  const commits = rows.filter((r) => r.isCommitment);
  const words = new Map(commits.map((r) => [r.id, meaningfulWords(r.quote)]));
  for (let i = 0; i < commits.length; i++) {
    for (let j = i + 1; j < commits.length; j++) {
      const a = commits[i]!;
      const b = commits[j]!;
      if (a.party !== b.party || a.key === b.key) continue;
      const wa = words.get(a.id)!;
      const wb = words.get(b.id)!;
      if (wa.size < 5 || wb.size < 5) continue;
      if (sameRepeatedPromise(a.quote, b.quote)) parent.set(find(b.id), find(a.id));
    }
  }
  const groups = new Map<string, typeof rows>();
  for (const r of commits) groups.set(find(r.id), [...(groups.get(find(r.id)) ?? []), r]);
  const links = new Map<string, string>();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const primary = [...list].sort((a, b) => b.confidence - a.confidence || a.id.localeCompare(b.id))[0]!;
    for (const r of list) if (r.id !== primary.id) links.set(r.id, primary.id);
  }
  return links;
}

/**
 * Une el texto de páginas seguidas: quita el número impreso al principio de la siguiente («43 cada año…») y rehace la
 * palabra cortada con guion al final de la anterior («pro-» + «gramas»).
 */
export function joinPages(texts: string[]): string {
  return texts.map((t) => t.trim()).reduce((a, t) => {
    const next = t.replace(/^\d{1,3}\s+/, '');
    return /\p{L}-$/u.test(a) && /^\p{Ll}/u.test(next) ? a.slice(0, -1) + next : `${a} ${next}`;
  });
}
