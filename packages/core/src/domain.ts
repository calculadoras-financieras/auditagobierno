// Vocabulario de dominio de Revisando Promesas.
// Estas listas DEBEN coincidir con las restricciones CHECK de packages/db/migrations;
// una prueba automática (test/domain-vs-sql.test.ts) lo comprueba en cada cambio.
// Las explicaciones públicas proceden de docs/04-metodologia.md (aprobada el 30-11-2026).

export const WORKFLOW_STATUSES = ['candidato', 'en_revision', 'aprobado', 'publicado', 'rechazado', 'archivado'] as const;
export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number];

export const COMMITMENT_ORIGINS = ['individual', 'compartido', 'acuerdo_coalicion', 'medida_gobierno'] as const;
export type CommitmentOrigin = (typeof COMMITMENT_ORIGINS)[number];

export const COMMITMENT_TYPES = [
  'legislativo', 'cuantitativo', 'cualitativo', 'presupuestario', 'administrativo', 'institucional',
] as const;
export type CommitmentType = (typeof COMMITMENT_TYPES)[number];

export const STATEMENT_KINDS = [
  'promesa_explicita', 'compromiso_condicionado', 'objetivo_general', 'intencion_politica',
  'opinion', 'declaracion_descriptiva', 'propuesta_tercero', 'pregunta_entrevistador',
] as const;
export type StatementKind = (typeof STATEMENT_KINDS)[number];

/** Tipos de declaración que pueden respaldar un compromiso (metodología §2). */
export const COMMITMENT_STATEMENT_KINDS = ['promesa_explicita', 'compromiso_condicionado', 'objetivo_general'] as const satisfies readonly StatementKind[];

export const EVIDENCE_KINDS = [
  'video', 'entrevista', 'debate', 'programa_electoral', 'documento', 'publicacion',
  'diario_sesiones', 'intervencion_parlamentaria', 'norma_juridica', 'estadistica_oficial',
] as const;
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

export const EVALUATION_STATUSES = [
  'cumplido', 'parcialmente_cumplido', 'en_ejecucion', 'incumplido',
  'sin_avances_acreditados', 'no_evaluable', 'suspendido_retirado', 'modificado',
] as const;
export type EvaluationStatus = (typeof EVALUATION_STATUSES)[number];

/** Nombre y explicación pública de cada estado (metodología §5). */
export const EVALUATION_STATUS_INFO: Record<EvaluationStatus, { label: string; description: string }> = {
  cumplido: {
    label: 'Cumplido',
    description: 'La acción comprometida se ha realizado o el objetivo se ha alcanzado dentro del plazo, según la metodología aprobada y con evidencia oficial.',
  },
  parcialmente_cumplido: {
    label: 'Parcialmente cumplido',
    description: 'Se ha realizado una parte sustancial y verificable, pero no la totalidad.',
  },
  en_ejecucion: {
    label: 'En ejecución',
    description: 'Hay pasos oficiales acreditados y el plazo no ha vencido.',
  },
  incumplido: {
    label: 'Incumplido',
    description: 'El plazo ha vencido sin cumplimiento, o se ha adoptado una decisión contraria explícita. Sin plazo, solo se aplica al acabar la legislatura.',
  },
  sin_avances_acreditados: {
    label: 'Sin avances acreditados',
    description: 'No consta ninguna actuación oficial verificable y el plazo no ha vencido. No significa incumplido.',
  },
  no_evaluable: {
    label: 'No evaluable',
    description: 'No existe un dato o criterio que permita evaluarlo con rigor. Se explica el motivo.',
  },
  suspendido_retirado: {
    label: 'Suspendido o retirado',
    description: 'El partido o el Gobierno ha anunciado expresamente que no lo hará.',
  },
  modificado: {
    label: 'Modificado',
    description: 'El compromiso se ha reformulado oficialmente; la versión original y la nueva siguen visibles.',
  },
};

export const PERIODICITIES = ['diaria', 'mensual', 'trimestral', 'semestral', 'anual', 'irregular'] as const;
export type Periodicity = (typeof PERIODICITIES)[number];

export const USER_ROLES = ['revisor', 'editor', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Nombre público de la web (decisión M-038). Hasta el 24-12-2026 se llamó «AuditaGobierno». */
export const SITE_NAME = 'Revisando Promesas';
/** Los textos aprobados con el nombre anterior no se modifican en la base de datos (cambiarlos anularía su aprobación): se muestran con el actual. */
export const withCurrentName = (s: string) => s.replaceAll('AuditaGobierno', SITE_NAME);

/** Aviso obligatorio de independencia (decisión M-012). */
export const INDEPENDENCE_NOTICE = 'Iniciativa independiente y no gubernamental';
export const TAGLINE = 'Promesas. Datos. Resultados.';
export const CAUSALITY_NOTICE =
  'La evolución de un indicador no demuestra por sí sola que el Gobierno sea responsable del resultado.';
