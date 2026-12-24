// Datos abiertos (requisito RNF-6): descarga en CSV y JSON de lo que ya es público en la web.
// Solo lee vistas públicas y elige las columnas una a una: nunca exporta datos internos (usuarios, notas de revisión,
// candidatos, borradores). Licencia de los datos propios: CC BY 4.0 (M-009).

export type Row = Record<string, string | number | null>;

export interface Dataset {
  id: string;
  title: string;
  description: string;
  license: string;
  columns: { key: string; label: string }[];
  load: (db: D1Database, site: string) => Promise<Row[]>;
}

// ------------------------------------------------------------------------------------------------- CSV

/**
 * CSV según RFC 4180: separador coma, comillas dobles, saltos de línea CRLF y marca UTF-8 (BOM) para que Excel lea bien
 * los acentos. Los textos que empiezan por = + - @ se protegen con un apóstrofo para que una hoja de cálculo no los
 * ejecute como fórmula; los números se escriben tal cual (con punto decimal).
 */
export function toCsv(columns: { key: string }[], rows: Row[]): string {
  const cell = (v: string | number | null | undefined): string => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
    const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const lines = [columns.map((c) => cell(c.key)).join(','), ...rows.map((r) => columns.map((c) => cell(r[c.key])).join(','))];
  return `﻿${lines.join('\r\n')}\r\n`;
}

export function toJson(d: Dataset, rows: Row[], generatedAt: string, site: string): string {
  return JSON.stringify(
    {
      metadatos: {
        conjunto: d.id,
        titulo: d.title,
        descripcion: d.description,
        licencia: d.license,
        editor: 'Revisando Promesas (iniciativa independiente y no gubernamental)',
        url: `${site}/datos`,
        generado: generatedAt,
        filas: rows.length,
        columnas: d.columns.map((c) => ({ nombre: c.key, descripcion: c.label })),
      },
      datos: rows.map((r) => Object.fromEntries(d.columns.map((c) => [c.key, r[c.key] ?? null]))),
    },
    null,
    2,
  );
}

// ------------------------------------------------------------------------------------------------- conjuntos

const OWN = 'Datos propios de Revisando Promesas: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/deed.es). Cite «Revisando Promesas» y el enlace.';
const QUOTES = 'Las citas son fragmentos breves de documentos de terceros, reproducidos con fines de análisis (art. 32 LPI); sus derechos pertenecen a sus autores. Consulte siempre el documento original enlazado.';
const STATS = 'Datos estadísticos del organismo indicado en cada fila (INE, Eurostat), reutilizados citando la fuente según sus condiciones de reutilización. Revisando Promesas no los modifica.';

export const DATASETS: Dataset[] = [
  {
    id: 'compromisos',
    title: 'Compromisos publicados',
    description: 'Un compromiso por fila, con su partido o partidos, área, tipo, plazo y estado de cumplimiento.',
    license: OWN,
    columns: [
      { key: 'codigo', label: 'Código público del compromiso' },
      { key: 'origen', label: 'individual, compartido, acuerdo_coalicion o medida_gobierno' },
      { key: 'partidos', label: 'Siglas de los partidos (separadas por « | »)' },
      { key: 'texto', label: 'Compromiso, redactado de forma neutral' },
      { key: 'area', label: 'Área temática' },
      { key: 'tipo', label: 'Tipo de compromiso' },
      { key: 'objetivo', label: 'Objetivo comprobable' },
      { key: 'plazo', label: 'Plazo tal como se formuló' },
      { key: 'fecha_limite', label: 'Fecha límite (AAAA-MM-DD), si existe' },
      { key: 'condicion', label: 'Condición, si es un compromiso condicionado' },
      { key: 'ambito_territorial', label: 'Ámbito territorial' },
      { key: 'administracion_competente', label: 'Administración competente' },
      { key: 'responsabilidad', label: 'electoral, ejecutiva o ambas' },
      { key: 'estado', label: 'Estado de cumplimiento' },
      { key: 'ultima_evaluacion', label: 'Fecha de la última evaluación aprobada' },
      { key: 'publicado', label: 'Fecha de publicación en Revisando Promesas' },
      { key: 'pendiente_revision', label: 'sí = publicada por el asistente con autorización del responsable y aún sin su revisión' },
      { key: 'url', label: 'Ficha pública' },
    ],
    load: async (db, site) => {
      const { results } = await db
        .prepare(
          `SELECT c.public_code AS codigo, c.origin AS origen,
                  (SELECT group_concat(p.acronym, ' | ') FROM v_public_commitment_parties p WHERE p.commitment_id = c.id) AS partidos,
                  c.normalized_text AS texto, cat.name AS area, c.commitment_type AS tipo, c.objective AS objetivo,
                  c.deadline_text AS plazo, c.deadline_date AS fecha_limite, c.condition_text AS condicion,
                  c.territorial_scope AS ambito_territorial, c.competent_administration AS administracion_competente,
                  c.responsibility AS responsabilidad, c.evaluation_status AS estado,
                  (SELECT MAX(e.evaluated_at) FROM v_public_evaluations e WHERE e.commitment_id = c.id) AS ultima_evaluacion,
                  c.published_at AS publicado,
                  CASE WHEN EXISTS (SELECT 1 FROM v_pending_review v WHERE v.commitment_id = c.id) THEN 'sí' ELSE 'no' END AS pendiente_revision
             FROM v_public_commitments c JOIN categories cat ON cat.id = c.category_id
            ORDER BY c.public_code`,
        )
        .all<Row>();
      return results.map((r) => ({ ...r, url: `${site}/compromisos/${r['codigo']}` }));
    },
  },
  {
    id: 'declaraciones',
    title: 'Declaraciones y evidencias',
    description: 'Una declaración por fila: cita literal y breve, partido, tipo, página o minuto y documento original.',
    license: `${OWN} ${QUOTES}`,
    columns: [
      { key: 'codigo_compromiso', label: 'Código del compromiso' },
      { key: 'partido', label: 'Partido que hizo la declaración' },
      { key: 'cita', label: 'Cita literal (fragmento breve)' },
      { key: 'tipo_declaracion', label: 'Tipo de declaración según la metodología' },
      { key: 'fecha', label: 'Fecha de la declaración' },
      { key: 'contexto', label: 'Contexto' },
      { key: 'pagina', label: 'Página del documento' },
      { key: 'pagina_fin', label: 'Página final, si la cita continúa en otra página' },
      { key: 'segundo_inicio', label: 'Segundo de inicio (vídeo o audio)' },
      { key: 'verificacion', label: 'verificado o fuente_secundaria' },
      { key: 'localizada_por', label: 'humano, regla o ia (siempre revisada por una persona)' },
      { key: 'documento_tipo', label: 'Tipo de documento' },
      { key: 'documento_titulo', label: 'Título del documento' },
      { key: 'documento_autor', label: 'Autor del documento' },
      { key: 'documento_url', label: 'Enlace al documento original' },
      { key: 'documento_publicado', label: 'Fecha de publicación del documento' },
      { key: 'documento_consultado', label: 'Fecha de consulta' },
      { key: 'documento_sha256', label: 'Huella SHA-256 del documento descargado' },
      { key: 'copia_archivada', label: 'Copia archivada' },
    ],
    load: async (db) => {
      const { results } = await db
        .prepare(
          `SELECT c.public_code AS codigo_compromiso, p.acronym AS partido, s.quote_text AS cita, s.statement_kind AS tipo_declaracion,
                  s.statement_date AS fecha, s.context AS contexto, s.page_number AS pagina, s.page_end AS pagina_fin, s.time_start_seconds AS segundo_inicio,
                  s.verification_status AS verificacion, s.extracted_by AS localizada_por,
                  e.kind AS documento_tipo, e.title AS documento_titulo, e.author AS documento_autor, e.original_url AS documento_url,
                  e.published_date AS documento_publicado, e.accessed_at AS documento_consultado, e.sha256 AS documento_sha256,
                  e.archived_copy_url AS copia_archivada
             FROM v_public_statements s
             JOIN v_public_commitments c ON c.id = s.commitment_id
             JOIN parties p ON p.id = s.party_id
             JOIN v_public_evidences e ON e.id = s.evidence_id
            ORDER BY c.public_code, s.id`,
        )
        .all<Row>();
      return results;
    },
  },
  {
    id: 'indicadores',
    title: 'Indicadores oficiales',
    description: 'Ficha de cada indicador publicado: qué mide, organismo, serie de origen, unidad y periodicidad.',
    license: `${OWN} ${STATS}`,
    columns: [
      { key: 'id', label: 'Identificador del indicador' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'definicion', label: 'Qué mide' },
      { key: 'organismo', label: 'Organismo que lo publica' },
      { key: 'codigo_serie', label: 'Código de la serie en el organismo' },
      { key: 'unidad', label: 'Unidad' },
      { key: 'periodicidad', label: 'Periodicidad' },
      { key: 'ambito', label: 'Ámbito territorial' },
      { key: 'area', label: 'Área temática' },
      { key: 'url_fuente', label: 'Fuente oficial' },
      { key: 'url_metodologia', label: 'Metodología del organismo' },
      { key: 'publicado', label: 'Fecha de publicación en Revisando Promesas' },
    ],
    load: async (db) => {
      const { results } = await db
        .prepare(
          `SELECT i.id, i.name AS nombre, i.definition AS definicion, i.organism AS organismo, i.source_series_code AS codigo_serie,
                  i.unit AS unidad, i.periodicity AS periodicidad, i.territorial_coverage AS ambito, c.name AS area,
                  i.source_url AS url_fuente, i.methodology_url AS url_metodologia, i.published_at AS publicado
             FROM v_public_indicators i LEFT JOIN categories c ON c.id = i.category_id
            ORDER BY i.id`,
        )
        .all<Row>();
      return results;
    },
  },
  {
    id: 'observaciones',
    title: 'Datos de los indicadores',
    description: 'Último valor conocido de cada periodo de cada indicador publicado, con su estado y su número de revisiones.',
    license: STATS,
    columns: [
      { key: 'indicador', label: 'Identificador del indicador' },
      { key: 'organismo', label: 'Organismo' },
      { key: 'periodo', label: 'Periodo (AAAA-MM, AAAA-Qn…)' },
      { key: 'inicio_periodo', label: 'Primer día del periodo' },
      { key: 'fin_periodo', label: 'Último día del periodo' },
      { key: 'valor', label: 'Valor numérico (punto decimal)' },
      { key: 'valor_original', label: 'Valor tal como lo publica el organismo' },
      { key: 'unidad', label: 'Unidad' },
      { key: 'estado_dato', label: 'definitivo, provisional, avance…' },
      { key: 'revisiones', label: 'Versiones capturadas de este periodo (1 = sin revisar)' },
      { key: 'capturado', label: 'Fecha de captura' },
      { key: 'publicado_por_organismo', label: 'Fecha de publicación del organismo, si se conoce' },
      { key: 'codigo_serie', label: 'Código de la serie en el organismo' },
    ],
    load: async (db) => {
      const { results } = await db
        .prepare(
          `SELECT o.indicator_id AS indicador, i.organism AS organismo, o.period AS periodo, o.period_start AS inicio_periodo,
                  o.period_end AS fin_periodo, o.value_numeric AS valor, o.value_original AS valor_original, o.unit AS unidad,
                  o.data_status AS estado_dato, o.revision_count AS revisiones, o.captured_at AS capturado,
                  o.source_published_at AS publicado_por_organismo, o.source_series_code AS codigo_serie
             FROM v_observations_current o JOIN v_public_indicators i ON i.id = o.indicator_id
            ORDER BY o.indicator_id, o.period_start`,
        )
        .all<Row>();
      return results;
    },
  },
];

export const datasetById = (id: string) => DATASETS.find((d) => d.id === id);
