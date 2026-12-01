// Formato de las fichas de compromiso y de evidencia que se guardan en data/ (una por archivo JSON).
// Guardarlas en el repositorio da un historial público de cada cambio (Git) además del de la base de datos.
import { z } from 'zod';
import {
  COMMITMENT_ORIGINS, COMMITMENT_STATEMENT_KINDS, COMMITMENT_TYPES, EVIDENCE_KINDS, STATEMENT_KINDS,
} from '@ag/core';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha en formato AAAA-MM-DD');
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{1,79}$/, 'Solo minúsculas, números y guiones');
const httpsUrl = z.string().url().refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'URL http(s)');

export const EvidenceFileSchema = z.object({
  id: slug,
  tipo: z.enum(EVIDENCE_KINDS),
  url: httpsUrl,
  titulo: z.string().min(3),
  autor: z.string().min(2), // partido, persona u organismo autor
  organismo_o_medio: z.string().min(2), // dónde se publicó
  fecha_publicacion: isoDate.nullable(),
  fecha_consulta: isoDate,
  /** Huella SHA-256 del archivo descargado (obligatoria en documentos descargables). */
  sha256: z.string().regex(/^[0-9a-f]{64}$/).nullable(),
  copia_archivada: httpsUrl.nullable(),
  licencia: z.string().min(3), // condiciones de uso / por qué se puede citar
  es_fuente_primaria: z.boolean(),
}).strict();
export type EvidenceFile = z.infer<typeof EvidenceFileSchema>;

const StatementSchema = z.object({
  id: slug,
  partido: slug, // id de la tabla parties
  persona: z.string().min(3).nullable(), // nombre del político, si la declaración es personal
  cita: z.string().min(10).max(1500), // texto LITERAL y breve
  tipo: z.enum(STATEMENT_KINDS),
  condicion: z.string().min(3).nullable(),
  fecha: isoDate.nullable(),
  lugar: z.string().nullable(),
  contexto: z.string().nullable(),
  evidencia: slug,
  pagina: z.number().int().positive().nullable(),
  pagina_fin: z.number().int().positive().nullable().optional(), // si la cita continúa en otra página
  segundo_inicio: z.number().int().nonnegative().nullable(),
  verificacion: z.enum(['pendiente_fuente_primaria', 'verificado', 'fuente_secundaria']),
  extraido_por: z.enum(['humano', 'regla', 'ia']),
  confianza: z.number().min(0).max(1).nullable(),
}).strict()
  .refine((s) => s.tipo !== 'compromiso_condicionado' || s.condicion !== null, { message: 'Un compromiso condicionado debe registrar la condición' })
  .refine((s) => s.pagina_fin == null || (s.pagina !== null && s.pagina_fin > s.pagina), { message: 'La página final debe ser posterior a la inicial' });

export const CommitmentFileSchema = z.object({
  codigo: z.string().regex(/^(PP|VOX|PPVOX|COAL|GOB)-[A-Z]{3}-\d{4}$/, 'Código tipo PP-VIV-0001'),
  origen: z.enum(COMMITMENT_ORIGINS),
  partidos: z.array(slug).min(1),
  texto_normalizado: z.string().min(10).max(500),
  categoria: slug,
  tipo: z.enum(COMMITMENT_TYPES),
  objetivo: z.string().min(3).nullable(),
  plazo_fecha: isoDate.nullable(),
  plazo_texto: z.string().nullable(),
  ambito_territorial: z.string().min(3),
  administracion_competente: z.enum(['estatal', 'autonomica', 'local', 'compartida', 'europea', 'desconocida']),
  responsabilidad: z.enum(['electoral', 'ejecutiva', 'ambas']),
  condicion: z.string().nullable(),
  legislatura: z.string().nullable(),
  declaraciones: z.array(StatementSchema).min(1),
  indicadores: z.array(z.object({ id: slug, relacion: z.enum(['directa', 'contextual']), nota: z.string().nullable() }).strict()),
  notas_revision: z.string().nullable(), // notas internas para el revisor (no se publican)
}).strict()
  .refine((c) => c.declaraciones.every((d) => c.partidos.includes(d.partido)), {
    message: 'Hay declaraciones de un partido que no figura en "partidos": nunca se atribuye a un partido lo que dijo otro',
  })
  .refine((c) => c.partidos.every((p) => c.declaraciones.some((d) => d.partido === p && (COMMITMENT_STATEMENT_KINDS as readonly string[]).includes(d.tipo))), {
    message: 'Cada partido del compromiso necesita al menos una declaración de tipo compromiso (promesa explícita, condicionada u objetivo verificable)',
  })
  .refine((c) => (c.origen === 'individual' ? c.partidos.length === 1 : c.partidos.length >= 2) || c.origen === 'medida_gobierno', {
    message: 'Un compromiso individual tiene un partido; uno compartido o de coalición, al menos dos',
  })
  .refine((c) => c.codigo.startsWith(c.origen === 'individual' ? c.partidos[0]!.toUpperCase() : c.origen === 'compartido' ? 'PPVOX' : c.origen === 'acuerdo_coalicion' ? 'COAL' : 'GOB'), {
    message: 'El prefijo del código no corresponde al origen/partido',
  });
export type CommitmentFile = z.infer<typeof CommitmentFileSchema>;
