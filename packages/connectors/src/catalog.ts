// Catálogo inicial de series oficiales para el MVP.
// Cada código se ha comprobado contra la API del organismo el 30-11-2026 (ver docs/10-conectores.md).
// Este catálogo NO publica nada: la ficha metodológica de cada indicador debe aprobarla un editor (Fase 10).

export interface CatalogEntry {
  id: string; // será el id del indicador en la base de datos
  name: string;
  organism: 'INE' | 'Eurostat';
  connector: 'ine' | 'eurostat';
  /** INE: código de serie. Eurostat: dataset y filtros que fijan una única serie. */
  source: { code: string } | { dataset: string; filters: Record<string, string> };
  periodicity: 'mensual' | 'trimestral';
  sourcePage: string;
  notes: string;
}

export const CATALOG: CatalogEntry[] = [
  {
    id: 'ine-ipc-variacion-anual',
    name: 'IPC. Índice general nacional. Variación anual',
    organism: 'INE',
    connector: 'ine',
    source: { code: 'IPC290750' },
    periodicity: 'mensual',
    sourcePage: 'https://www.ine.es/consul/serie.do?s=IPC290750',
    notes: 'Tabla 76125 (ECOICOP ver.2, base 2025). La serie anterior (IPC251856, base 2021) termina en diciembre de 2025: ruptura de serie que debe documentarse. El último mes suele publicarse primero como "Avance".',
  },
  {
    id: 'ine-epa-tasa-paro',
    name: 'EPA. Tasa de paro. Ambos sexos. Total nacional',
    organism: 'INE',
    connector: 'ine',
    source: { code: 'EPA452434' },
    periodicity: 'trimestral',
    sourcePage: 'https://www.ine.es/consul/serie.do?s=EPA452434',
    notes: 'Tabla 65334. Dato trimestral, sin ajuste estacional.',
  },
  {
    id: 'ine-pib-variacion-anual',
    name: 'PIB a precios de mercado. Volumen encadenado. Variación anual (ajustado de estacionalidad y calendario)',
    organism: 'INE',
    connector: 'ine',
    source: { code: 'CNTR6654' },
    periodicity: 'trimestral',
    sourcePage: 'https://www.ine.es/consul/serie.do?s=CNTR6654',
    notes: 'Contabilidad Nacional Trimestral (CNTR2010), tabla 67822. Las cifras se revisan en publicaciones posteriores.',
  },
  {
    id: 'eurostat-tasa-paro-mensual',
    name: 'Tasa de paro mensual (Eurostat). España. Desestacionalizada',
    organism: 'Eurostat',
    connector: 'eurostat',
    source: { dataset: 'une_rt_m', filters: { geo: 'ES', s_adj: 'SA', age: 'TOTAL', sex: 'T', unit: 'PC_ACT' } },
    periodicity: 'mensual',
    sourcePage: 'https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table',
    notes: 'Estimación mensual armonizada y desestacionalizada; difiere de la EPA trimestral del INE por método. El último mes puede figurar sin dato.',
  },
  {
    id: 'eurostat-ipca-variacion-anual',
    name: 'IPCA (HICP). España. Índice general. Tasa anual',
    organism: 'Eurostat',
    connector: 'eurostat',
    source: { dataset: 'prc_hicp_minr', filters: { geo: 'ES', coicop18: 'TOTAL', unit: 'RCH_A' } },
    periodicity: 'mensual',
    sourcePage: 'https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table',
    notes: 'ECOICOP ver.2. Sustituye al dataset prc_hicp_manr, que termina en diciembre de 2025.',
  },
  {
    id: 'eurostat-deuda-publica-pib',
    name: 'Deuda de las Administraciones Públicas (% del PIB). España. Trimestral',
    organism: 'Eurostat',
    connector: 'eurostat',
    source: { dataset: 'gov_10q_ggdebt', filters: { geo: 'ES', sector: 'S13', na_item: 'GD', unit: 'PC_GDP' } },
    periodicity: 'trimestral',
    sourcePage: 'https://ec.europa.eu/eurostat/databrowser/view/gov_10q_ggdebt/default/table',
    notes: 'Deuda según el Protocolo de Déficit Excesivo. Los últimos trimestres suelen ser provisionales (marca "p").',
  },
];
