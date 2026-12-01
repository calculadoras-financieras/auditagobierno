// Datos de la portada: «lo que más preocupa» según el barómetro oficial del CIS (decisiones del propietario, 01-12-2026).
// Lista completa de áreas con compromisos, ordenadas por la cifra del CIS, con dos preguntas: problema de España y
// problema que afecta personalmente, y su desglose por edad. Cada área se relaciona con UNA categoría del CIS (sin sumas).
// Los ficheros viven en data/portada/ (historial en Git). Solo se muestra en público con aprobación humana.
import { z } from 'zod';

const pct = z.number().min(0).max(100);
const byAge = z.array(pct.nullable()).length(7);

const Area = z.object({
  categoria: z.string().regex(/^[a-z-]+$/),
  problema_cis: z.string().min(3),
  espana: pct,
  personal: pct,
  espana_por_edad: byAge,
  personal_por_edad: byAge,
});

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const cisUrl = z.string().startsWith('https://www.cis.es/');

export const Barometer = z.object({
  version: z.literal(2),
  fuente: z.string().min(3),
  estudio: z.string().regex(/^\d+$/),
  titulo: z.string().min(3),
  trabajo_de_campo: z.string().min(3),
  publicado: date,
  url: cisUrl,
  url_estudio: cisUrl,
  documentos: z.array(z.object({ titulo: z.string(), url: cisUrl, sha256: z.string().regex(/^[0-9a-f]{64}$/), paginas: z.string().nullable() })).min(1),
  consultado: date,
  preguntas: z.object({ espana: z.string().min(10), personal: z.string().min(10) }),
  medida: z.string().min(10),
  grupos_edad: z.array(z.string()).length(7),
  areas: z.array(Area).min(1),
  sin_equivalente: z.array(z.string().regex(/^[a-z-]+$/)),
  nota: z.string(),
  sustituye: z.string().nullable(),
  aprobado_por: z.string().min(1).nullable(),
  aprobado_el: date.nullable(),
});
export type Barometer = z.infer<typeof Barometer>;
export type BarometerArea = Barometer['areas'][number];

const FILES = import.meta.glob<{ default: unknown }>('../../../../data/portada/cis-*.json', { eager: true });

/** Todos los barómetros válidos, del más reciente al más antiguo. Un fichero inválido hace fallar la compilación y las pruebas. */
export function allBarometers(files: Record<string, { default: unknown }> = FILES): Barometer[] {
  return Object.entries(files)
    .map(([path, mod]) => {
      const r = Barometer.safeParse(mod.default);
      if (!r.success) throw new Error(`Fichero de portada no válido: ${path}: ${r.error.message}`);
      return r.data;
    })
    .sort((a, b) => b.publicado.localeCompare(a.publicado));
}

export const isApproved = (b: Barometer) => b.aprobado_por !== null && b.aprobado_el !== null;

/**
 * Barómetro que se muestra: el más reciente aprobado. En desarrollo local también se enseña uno pendiente,
 * marcado como «pendiente de aprobación», para poder revisarlo antes de aprobarlo.
 */
export function currentBarometer(isDev: boolean, list: Barometer[] = allBarometers()): { data: Barometer; pending: boolean } | null {
  const approved = list.find(isApproved);
  if (approved) return { data: approved, pending: false };
  if (isDev && list[0]) return { data: list[0], pending: true };
  return null;
}

export interface ConcernBlock<T> {
  categoryId: string;
  area: BarometerArea | null; // null = sin equivalente claro en el CIS
  items: T[];
}

/**
 * Bloques de la portada: cada área con compromisos publicados, ordenadas de mayor a menor cifra del CIS
 * («problema de España»); las áreas sin equivalente en el CIS van al final, en el orden oficial de áreas.
 */
export function concernBlocks<T extends { category_id: string }>(b: Barometer, items: T[], categoryOrder: string[]): ConcernBlock<T>[] {
  const withItems = categoryOrder.filter((c) => items.some((i) => i.category_id === c));
  const blocks = withItems.map((c) => ({ categoryId: c, area: b.areas.find((a) => a.categoria === c) ?? null, items: items.filter((i) => i.category_id === c) }));
  return [
    ...blocks.filter((x) => x.area).sort((x, y) => y.area!.espana - x.area!.espana),
    ...blocks.filter((x) => !x.area),
  ];
}
