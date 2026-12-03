// Formato común que devuelven todos los conectores estadísticos.
// Se conserva SIEMPRE el valor original tal como lo publica el organismo.

/** Mismos valores que la columna observations.data_status de la base de datos. */
export type DataStatus = 'provisional' | 'definitivo' | 'avance' | 'estimado' | 'confidencial' | 'desconocido';

export interface NormalizedObservation {
  /** '2026', '2026-S1', '2026-Q3', '2026-10' o '2026-10-15' (mismo formato que la base de datos). */
  period: string;
  periodStart: string; // AAAA-MM-DD
  periodEnd: string; // AAAA-MM-DD
  valueOriginal: string; // tal cual lo publica el organismo
  valueNumeric: number | null; // null si es confidencial o no numérico
  unit: string;
  dataStatus: DataStatus;
  /** Marcas originales del organismo (p. ej. Eurostat 'p', 'e', 'b'). */
  sourceFlags: string[];
  sourceSeriesCode: string;
}

export interface SeriesResult {
  connector: 'ine' | 'eurostat' | 'mivau' | 'segsocial' | 'sepe' | 'sanidad' | 'interior';
  sourceSeriesCode: string;
  sourceUrl: string; // URL exacta consultada
  seriesName: string; // nombre que da el organismo
  unit: string;
  /** Fecha de actualización declarada por el organismo, si la da. */
  sourceUpdatedAt: string | null;
  fetchedAt: string;
  payloadSha256: string; // huella del contenido recibido
  observations: NormalizedObservation[];
}

export class ConnectorError extends Error {
  readonly connector: string;
  readonly url: string;
  readonly status: number | undefined;

  constructor(message: string, connector: string, url: string, status?: number) {
    super(message);
    this.name = 'ConnectorError';
    this.connector = connector;
    this.url = url;
    this.status = status;
  }
}
