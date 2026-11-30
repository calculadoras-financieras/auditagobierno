// Lectura y validación de las fichas de data/compromisos y data/evidencias.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { CommitmentFileSchema, EvidenceFileSchema, type CommitmentFile, type EvidenceFile } from './schema.ts';
import { MethodologyFileSchema, type MethodologyFile } from './methodology.ts';

export interface LoadedData {
  commitments: { file: string; data: CommitmentFile }[];
  evidences: { file: string; data: EvidenceFile }[];
  methodologies: { file: string; data: MethodologyFile }[];
  errors: string[];
}

function jsonFiles(dir: string): string[] {
  let out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  for (const name of entries.sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out = out.concat(jsonFiles(p));
    else if (name.endsWith('.json')) out.push(p);
  }
  return out;
}

/** Valida forma y coherencia interna (códigos únicos, evidencias existentes, nombre de archivo = código/id). */
export function loadData(root: string): LoadedData {
  const res: LoadedData = { commitments: [], evidences: [], methodologies: [], errors: [] };
  const rel = (p: string) => relative(root, p).replaceAll('\\', '/');

  for (const f of jsonFiles(join(root, 'data', 'evidencias'))) {
    try {
      const r = EvidenceFileSchema.safeParse(JSON.parse(readFileSync(f, 'utf8')));
      if (!r.success) res.errors.push(`${rel(f)}: ${r.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
      else if (!f.endsWith(`${r.data.id}.json`)) res.errors.push(`${rel(f)}: el nombre del archivo debe ser ${r.data.id}.json`);
      else res.evidences.push({ file: rel(f), data: r.data });
    } catch (e) {
      res.errors.push(`${rel(f)}: JSON no válido (${(e as Error).message})`);
    }
  }
  for (const f of jsonFiles(join(root, 'data', 'compromisos'))) {
    try {
      const r = CommitmentFileSchema.safeParse(JSON.parse(readFileSync(f, 'utf8')));
      if (!r.success) res.errors.push(`${rel(f)}: ${r.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
      else if (!f.endsWith(`${r.data.codigo}.json`)) res.errors.push(`${rel(f)}: el nombre del archivo debe ser ${r.data.codigo}.json`);
      else res.commitments.push({ file: rel(f), data: r.data });
    } catch (e) {
      res.errors.push(`${rel(f)}: JSON no válido (${(e as Error).message})`);
    }
  }

  for (const f of jsonFiles(join(root, 'data', 'metodologias'))) {
    try {
      const r = MethodologyFileSchema.safeParse(JSON.parse(readFileSync(f, 'utf8')));
      if (!r.success) res.errors.push(`${rel(f)}: ${r.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
      else if (!f.endsWith(`${r.data.codigo}.v${r.data.version}.json`)) res.errors.push(`${rel(f)}: el nombre del archivo debe ser ${r.data.codigo}.v${r.data.version}.json`);
      else res.methodologies.push({ file: rel(f), data: r.data });
    } catch (e) {
      res.errors.push(`${rel(f)}: JSON no válido (${(e as Error).message})`);
    }
  }

  const evIds = new Set<string>();
  for (const e of res.evidences) {
    if (evIds.has(e.data.id)) res.errors.push(`${e.file}: evidencia duplicada ${e.data.id}`);
    evIds.add(e.data.id);
    if (['programa_electoral', 'documento', 'publicacion', 'diario_sesiones', 'norma_juridica'].includes(e.data.tipo) && !e.data.sha256) {
      res.errors.push(`${e.file}: un documento descargable debe tener su huella sha256`);
    }
  }
  const codes = new Set<string>();
  for (const c of res.commitments) {
    if (codes.has(c.data.codigo)) res.errors.push(`${c.file}: código duplicado ${c.data.codigo}`);
    codes.add(c.data.codigo);
    const stIds = new Set<string>();
    for (const s of c.data.declaraciones) {
      if (stIds.has(s.id)) res.errors.push(`${c.file}: declaración duplicada ${s.id}`);
      stIds.add(s.id);
      if (!evIds.has(s.evidencia)) res.errors.push(`${c.file}: la declaración ${s.id} usa la evidencia inexistente ${s.evidencia}`);
      const ev = res.evidences.find((e) => e.data.id === s.evidencia)?.data;
      if (ev && s.verificacion === 'verificado' && ['programa_electoral', 'documento', 'publicacion', 'diario_sesiones'].includes(ev.tipo) && s.pagina === null) {
        res.errors.push(`${c.file}: la declaración ${s.id} es verificada y debe indicar la página del documento`);
      }
    }
  }
  for (const m of res.methodologies) {
    const c = res.commitments.find((x) => x.data.codigo === m.data.codigo)?.data;
    if (!c) res.errors.push(`${m.file}: no existe la ficha del compromiso ${m.data.codigo}`);
    else if (c.tipo !== m.data.tipo) res.errors.push(`${m.file}: el tipo (${m.data.tipo}) no coincide con el del compromiso (${c.tipo})`);
    else if (c.plazo_fecha && m.data.periodo.fin !== 'plazo_propio') {
      res.errors.push(`${m.file}: el compromiso tiene fecha límite (${c.plazo_fecha}); la metodología debe usar periodo.fin = plazo_propio`);
    }
  }
  return res;
}

export { commitmentId, statementId } from './ids.ts';
