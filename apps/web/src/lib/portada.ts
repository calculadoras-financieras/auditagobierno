// Datos de la portada: «lo que más preocupa» según el barómetro oficial del CIS (decisión del propietario, 01-12-2026).
// Los ficheros viven en data/portada/ (historial en Git: nunca se sobrescriben; cada barómetro es un fichero nuevo).
// Solo se muestra en público un barómetro con aprobación humana (aprobado_por y aprobado_el).
import { z } from 'zod';

const Problem = z.object({
  nombre: z.string().min(3),
  porcentaje: z.number().min(0).max(100),
  categorias: z.array(z.string().regex(/^[a-z-]+$/)).min(1),
});

export const Barometer = z.object({
  fuente: z.string().min(3),
  estudio: z.string().regex(/^\d+$/),
  titulo: z.string().min(3),
  trabajo_de_campo: z.string().min(3),
  publicado: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  url: z.string().startsWith('https://www.cis.es/'),
  url_estudio: z.string().startsWith('https://www.cis.es/'),
  consultado: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  medida: z.string().min(3),
  problemas: z.array(Problem).min(1),
  nota: z.string(),
  aprobado_por: z.string().min(1).nullable(),
  aprobado_el: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});
export type Barometer = z.infer<typeof Barometer>;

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
