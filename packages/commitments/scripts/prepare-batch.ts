// Preselección del asistente (decisiones M-025 y M-026 del propietario): convierte un lote preparado
// (data/preseleccion/<lote>.json) en fichas de compromiso y metodologías en data/, más la clasificación de las frases
// candidatas (data/preseleccion/<lote>.triage.json) que luego se carga con `npm run triage-load`.
// - Las citas se copian LITERALMENTE de las frases candidatas extraídas del programa (nunca se escriben a mano):
//   en el lote solo se indica partido, página y el comienzo de la frase, y el script exige una coincidencia única.
// - No aprueba ni publica nada: las fichas llegan «en revisión» y las publica el propietario por lotes desde el panel.
// Uso: npm run prepare-batch -w @ag/commitments -- --lote data/preseleccion/lote-02-vivienda.json [--write]
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { CommitmentFileSchema } from '../src/schema.ts';
import { cleanText, splitPages } from '../src/candidates.ts';
import { MethodologyFileSchema } from '../src/methodology.ts';
import { parseArgs, ROOT } from './common.ts';

/** `recorte`: parte LITERAL de la frase que se publica (para quitar restos de títulos o números de página pegados). */
type Ref = { partido: string; pagina: number; cita: string; recorte?: string; programa?: boolean; medida?: string };
// `programa: true`: frase del programa que el buscador NO detectó como candidata. `cita` es entonces la frase COMPLETA y
// el script comprueba que aparece literalmente en esa página del texto del programa (data/raw/<partido>.raw.txt).
type Kind = 'promesa_explicita' | 'compromiso_condicionado' | 'objetivo_general';
interface Ficha {
  codigo: string;
  partidos: string[];
  texto: string;
  categoria: string;
  tipo: 'legislativo' | 'cuantitativo' | 'cualitativo' | 'presupuestario' | 'administrativo' | 'institucional';
  objetivo: string;
  plazo_texto?: string | null;
  condicion?: string | null;
  administracion?: 'estatal' | 'autonomica' | 'local' | 'compartida' | 'europea';
  /** Frases que forman la promesa (se publican como declaraciones). */
  declaraciones: (Ref & { tipo?: Kind; condicion?: string })[];
  /** Otras frases de la misma promesa que no hace falta repetir (p. ej., el título de la medida en mayúsculas). */
  tambien?: Ref[];
  /** Frases vagas del mismo tema y partido: se muestran como contexto, no cuentan ni se evalúan (M-026). */
  contexto?: Ref[];
  metodologia: {
    que: string; // «se comprueba si …»
    cumplido: string;
    parcial?: string;
    nota?: string;
    hitos?: string[];
    normas?: { boe_id: string; titulo: string }[];
    plazo_propio?: string; // si el compromiso fija su propio plazo («antes de 2029»)
    fuentes_extra?: { nombre: string; url: string | null }[];
  };
  notas_revision?: string;
}
interface Lote {
  lote: string;
  fichas: Ficha[];
  dudosas?: (Ref & { nota: string })[];
  /** Frases de promesas YA PUBLICADAS: el propietario las confirma con un clic («Es otra declaración de…»). */
  existentes?: (Ref & { codigo: string; nota?: string })[];
  vagas?: (Ref & { nota: string })[];
}

const EVIDENCE: Record<string, { id: string; fecha: string }> = {
  pp: { id: 'pp-programa-generales-2026', fecha: '2026-11-10' },
  vox: { id: 'vox-programa-generales-2026', fecha: '2026-11-12' },
};
const TYPE_LABEL: Record<Ficha['tipo'], string> = {
  legislativo: 'legislativo', cuantitativo: 'cuantitativo', cualitativo: 'cualitativo', presupuestario: 'presupuestario',
  administrativo: 'administrativo', institucional: 'institucional',
};
const TAIL = 'La evaluación empieza con la toma de posesión del nuevo Gobierno (fecha oficial publicada en el BOE). Si el partido no forma parte del Gobierno, se evalúa igual el resultado, indicando que su responsabilidad es electoral. Si una norma publicada es anulada después por los tribunales, el estado se revisa y se explica.';

const args = parseArgs(process.argv.slice(2));
const lotePath = args.get('lote');
if (!lotePath) throw new Error('Falta --lote');
const lote = JSON.parse(readFileSync(resolve(ROOT, lotePath), 'utf8')) as Lote;
const write = args.get('write') === 'true';

// ── Frases candidatas del programa (las mismas que se cargaron en la bandeja, con el mismo identificador) ──
interface Raw { page: number; measure: string | null; quote: string; confidence: number }
const raw = new Map<string, Raw[]>();
const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
for (const p of Object.keys(EVIDENCE)) {
  raw.set(p, (JSON.parse(readFileSync(resolve(ROOT, `data/raw/candidatos/${p}.candidatos.json`), 'utf8')) as { candidatos: Raw[] }).candidatos);
}
const candidateId = (p: string, c: Raw) => `cand-${p}-${createHash('sha256').update(`${EVIDENCE[p]!.id}|${c.page}|${c.quote}`).digest('hex').slice(0, 16)}`;
const used = new Map<string, string>();
const programPages = new Map<string, Map<number, string>>();
function programPage(p: string, page: number): string {
  if (!programPages.has(p)) {
    const m = new Map<number, string>();
    for (const file of [`data/raw/${p}.raw.txt`, `data/raw/${p}.txt`]) {
      if (!existsSync(resolve(ROOT, file))) continue;
      for (const pg of splitPages(readFileSync(resolve(ROOT, file), 'utf8'))) m.set(pg.page, `${m.get(pg.page) ?? ''} ${norm(cleanText(pg.text))}`);
    }
    programPages.set(p, m);
  }
  return programPages.get(p)!.get(page) ?? '';
}
/** Frase del programa no detectada por el buscador: debe estar literalmente en esa página. */
function fromProgram(r: Ref, where: string): Raw & { id: null } {
  if (!programPage(r.partido, r.pagina).includes(norm(r.cita))) throw new Error(`${where}: «${r.cita.slice(0, 50)}…» no aparece literalmente en la página ${r.pagina} del programa de ${r.partido}`);
  return { page: r.pagina, measure: null, quote: r.cita, confidence: null as unknown as number, id: null };
}
function find(r: Ref, where: string): Raw & { id: string } {
  const list = raw.get(r.partido);
  if (!list) throw new Error(`${where}: partido desconocido ${r.partido}`);
  const hits = list.filter((c) => c.page === r.pagina && norm(c.quote).startsWith(norm(r.cita)));
  if (hits.length !== 1) throw new Error(`${where}: «${r.cita}» (p. ${r.pagina}, ${r.partido}) coincide con ${hits.length} frases; hace falta exactamente 1`);
  const c = hits[0]!;
  const id = candidateId(r.partido, c);
  if (r.recorte !== undefined && !c.quote.includes(r.recorte)) throw new Error(`${where}: el recorte «${r.recorte}» no es una parte literal de la frase`);
  if (used.has(id)) throw new Error(`${where}: la frase «${r.cita}» ya se usó en ${used.get(id)}`);
  used.set(id, where);
  return { ...c, id, quote: r.recorte ?? c.quote };
}

const triage: { id: string; triage: 'clara' | 'dudosa' | 'vaga'; ficha: string | null; nota: string | null; existente?: string }[] = [];
const outputs: { path: string; data: unknown }[] = [];
const errors: string[] = [];
const dirOf = (code: string) => code.split('-')[0]!.toLowerCase();

for (const f of lote.fichas) {
  try {
    const decl = f.declaraciones.map((d, i) => {
      const c = d.programa ? fromProgram(d, f.codigo) : find(d, f.codigo);
      if (c.id) triage.push({ id: c.id, triage: 'clara', ficha: f.codigo, nota: null });
      const tipo: Kind = d.tipo ?? (d.condicion ? 'compromiso_condicionado' : 'promesa_explicita');
      return {
        id: `d${i + 1}`, partido: d.partido, persona: null, cita: c.quote, tipo, condicion: d.condicion ?? null,
        fecha: EVIDENCE[d.partido]!.fecha, lugar: null,
        contexto: `Programa electoral para las elecciones generales del 29-11-2026${(c.measure ?? d.medida) ? ` (medida ${c.measure ?? d.medida})` : ''}`,
        evidencia: EVIDENCE[d.partido]!.id, pagina: c.page, segundo_inicio: null, verificacion: 'verificado' as const,
        extraido_por: d.programa ? ('humano' as const) : ('regla' as const), confianza: d.programa ? null : c.confidence,
      };
    });
    for (const t of f.tambien ?? []) triage.push({ id: find(t, f.codigo).id, triage: 'clara', ficha: f.codigo, nota: null });
    const ctx = (f.contexto ?? []).map((t, i) => {
      const c = t.programa ? fromProgram(t, f.codigo) : find(t, f.codigo);
      if (c.id) triage.push({ id: c.id, triage: 'vaga', ficha: f.codigo, nota: null });
      return {
        id: `c${i + 1}`, partido: t.partido, persona: null, cita: c.quote, tipo: 'intencion_politica' as const, condicion: null,
        fecha: EVIDENCE[t.partido]!.fecha, lugar: null,
        contexto: `Programa electoral para las elecciones generales del 29-11-2026${(c.measure ?? t.medida) ? ` (medida ${c.measure ?? t.medida})` : ''}. Declaración relacionada: no forma parte del compromiso`,
        evidencia: EVIDENCE[t.partido]!.id, pagina: c.page, segundo_inicio: null, verificacion: 'verificado' as const,
        extraido_por: t.programa ? ('humano' as const) : ('regla' as const), confianza: t.programa ? null : c.confidence,
      };
    });
    const commitment = CommitmentFileSchema.parse({
      codigo: f.codigo, origen: f.partidos.length > 1 ? 'compartido' : 'individual', partidos: f.partidos, texto_normalizado: f.texto,
      categoria: f.categoria, tipo: f.tipo, objetivo: f.objetivo, plazo_fecha: null, plazo_texto: f.plazo_texto ?? null,
      ambito_territorial: 'España', administracion_competente: f.administracion ?? 'estatal', responsabilidad: 'electoral',
      condicion: f.condicion ?? null, legislatura: null, declaraciones: [...decl, ...ctx], indicadores: [],
      notas_revision: [`Preparada por el asistente (preselección, lote ${lote.lote}); citas copiadas de las frases extraídas del programa.`, f.notas_revision].filter(Boolean).join(' '),
    });
    const m = f.metodologia;
    const isLaw = f.tipo === 'legislativo';
    const methodology = MethodologyFileSchema.parse({
      codigo: f.codigo, version: 1, tipo: f.tipo,
      descripcion: `Compromiso ${TYPE_LABEL[f.tipo]}: se comprueba si ${m.que}${m.que.endsWith('.') ? '' : '.'}${m.nota ? ` ${m.nota}` : ''} ${TAIL}`,
      periodo: m.plazo_propio ? { inicio: 'toma_de_posesion', fin: 'plazo_propio', plazo_propio_texto: m.plazo_propio } : { inicio: 'toma_de_posesion', fin: 'fin_legislatura', plazo_propio_texto: null },
      fuentes: [
        { nombre: 'Boletín Oficial del Estado (BOE)', url: 'https://www.boe.es' },
        ...(isLaw ? [{ nombre: 'Congreso de los Diputados (tramitación de iniciativas)', url: 'https://www.congreso.es' }] : []),
        { nombre: 'Referencias del Consejo de Ministros (La Moncloa)', url: 'https://www.lamoncloa.gob.es' },
        ...(m.fuentes_extra ?? []),
      ],
      normas_afectadas: m.normas ?? [], indicadores: [],
      hitos: m.hitos ?? (isLaw
        ? ['El Consejo de Ministros aprueba un proyecto de ley o un real decreto-ley con ese contenido, o un grupo parlamentario del partido registra una proposición de ley.',
          'La iniciativa se tramita en las Cortes (toma en consideración o convalidación).',
          'Las Cortes la aprueban y se publica en el BOE.', 'La norma entra en vigor.']
        : ['El Gobierno anuncia oficialmente la medida o la lleva al Consejo de Ministros.', 'La medida se aprueba oficialmente (Consejo de Ministros o BOE).', 'La medida se pone en marcha.']),
      formula: isLaw
        ? { tipo: 'publicacion_norma', descripcion: 'Se comprueba en el BOE si se ha publicado una norma con el contenido comprometido y en qué paso de su tramitación está. No se calculan porcentajes.' }
        : { tipo: 'hitos', descripcion: 'Se comprueba qué pasos oficiales constan en el BOE o en las referencias del Consejo de Ministros. No se calculan porcentajes.' },
      criterios: {
        cumplido: m.cumplido,
        parcialmente_cumplido: m.parcial ?? 'Se aprueba solo una parte de lo comprometido, o con un alcance claramente menor.',
        en_ejecucion: isLaw ? 'Consta al menos el primer paso (proyecto, real decreto-ley o proposición de ley registrada) y la legislatura no ha terminado.' : 'Consta el anuncio oficial o el inicio de la tramitación y la legislatura no ha terminado.',
        incumplido: m.plazo_propio ? `Vence el plazo comprometido (${m.plazo_propio}) sin que conste oficialmente lo comprometido.` : isLaw ? 'Termina la legislatura sin que se haya publicado en el BOE una norma con ese contenido.' : 'Termina la legislatura sin que conste oficialmente lo comprometido.',
        sin_avances_acreditados: 'No consta ninguno de los pasos y la legislatura no ha terminado. No significa incumplido.',
        no_evaluable: 'Solo si las fuentes oficiales no permitieran determinar qué se ha aprobado; se explicará el motivo.',
        suspendido_retirado: 'El partido o el Gobierno anuncia oficialmente que no lo hará, con evidencia documental.',
        modificado: 'El partido o el Gobierno reformula oficialmente el compromiso; se registra la nueva versión y se evalúa con una nueva metodología, manteniendo visible la original.',
      },
      comprobacion_automatica: null, notas_revision: null,
    });
    const cPath = `data/compromisos/${dirOf(f.codigo)}/${f.codigo}.json`;
    const mPath = `data/metodologias/${f.codigo}.v1.json`;
    for (const p of [cPath, mPath]) if (existsSync(resolve(ROOT, p)) && args.get('overwrite') !== 'true') throw new Error(`${p} ya existe (use --overwrite solo si aún no se ha cargado)`);
    outputs.push({ path: cPath, data: commitment }, { path: mPath, data: methodology });
  } catch (e) {
    errors.push(`${f.codigo}: ${(e as Error).message}`);
  }
}
for (const d of lote.dudosas ?? []) {
  try { triage.push({ id: find(d, 'dudosas').id, triage: 'dudosa', ficha: null, nota: d.nota }); } catch (e) { errors.push((e as Error).message); }
}
for (const d of lote.existentes ?? []) {
  try {
    if (!/^(PP|VOX|PPVOX)-[A-Z]{3}-\d{4}$/.test(d.codigo) || !existsSync(resolve(ROOT, `data/compromisos/${dirOf(d.codigo)}/${d.codigo}.json`))) throw new Error(`existentes: ${d.codigo} no existe`);
    triage.push({ id: find(d, 'existentes').id, triage: 'vaga', ficha: null, existente: d.codigo,
      nota: d.nota ?? `Ya registrada como ${d.codigo}: confírmalo con «Es otra declaración de ${d.codigo}»` });
  } catch (e) { errors.push((e as Error).message); }
}
for (const d of lote.vagas ?? []) {
  try { triage.push({ id: find(d, 'vagas').id, triage: 'vaga', ficha: null, nota: d.nota }); } catch (e) { errors.push((e as Error).message); }
}
const codes = lote.fichas.map((f) => f.codigo);
if (new Set(codes).size !== codes.length) errors.push('Hay códigos de ficha repetidos en el lote');

if (errors.length) {
  console.error(`Errores (${errors.length}):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Lote ${lote.lote}: ${lote.fichas.length} fichas; frases clasificadas: ${triage.filter((t) => t.triage === 'clara').length} claras, ${triage.filter((t) => t.triage === 'vaga').length} vagas, ${triage.filter((t) => t.triage === 'dudosa').length} dudosas.`);
if (!write) {
  console.log('Simulación: no se ha escrito nada (añada --write).');
} else {
  for (const o of outputs) {
    mkdirSync(dirname(resolve(ROOT, o.path)), { recursive: true });
    writeFileSync(resolve(ROOT, o.path), `${JSON.stringify(o.data, null, 2)}\n`);
  }
  const tPath = lotePath.replace(/\.json$/, '.triage.json');
  writeFileSync(resolve(ROOT, tPath), `${JSON.stringify({ lote: lote.lote, frases: triage }, null, 2)}\n`);
  console.log(`Escritas ${outputs.length / 2} fichas con su metodología y ${tPath}.`);
}
