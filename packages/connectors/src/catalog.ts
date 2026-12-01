// Catálogo de indicadores oficiales con su FICHA METODOLÓGICA.
// Cada código se ha comprobado contra la API del organismo el 30-11-2026 (ver docs/10-conectores.md).
// Las fichas no se publican hasta que el propietario las aprueba (registro en la base de datos con approved_by).

export interface CatalogEntry {
  id: string; // id del indicador en la base de datos
  name: string;
  organism: 'INE' | 'Eurostat' | 'Ministerio de Vivienda';
  connector: 'ine' | 'eurostat' | 'mivau';
  /**
   * INE: código de serie. Eurostat: dataset y filtros que fijan una única serie.
   * Ministerio de Vivienda: tablas del boletín estadístico; si son varias, la serie es su SUMA (misma unidad y organismo).
   */
  source: { code: string } | { dataset: string; filters: Record<string, string> } | { tables: string[] };
  periodicity: 'mensual' | 'trimestral';
  /** Unidad en español, tal como se mostrará. */
  unit: string;
  categoryId: string; // categorías de la migración 0007
  /** Qué mide, en lenguaje claro (ficha pública). */
  definition: string;
  /** Cómo se elabora y qué limitaciones tiene (ficha pública). */
  methodology: string;
  methodologyUrl: string; // página oficial de metodología (comprobada)
  sourcePage: string; // página oficial de la serie (comprobada)
  territorialCoverage: string;
  /** Histórico que se carga la primera vez. */
  historyFrom: string; // AAAA-MM-DD
  notes: string; // notas internas para revisores
  /** Misma magnitud medida por otro organismo: se muestran juntas, sin elegir una como "correcta". */
  comparesWith?: { id: string; note: string };
}

export const CATALOG: CatalogEntry[] = [
  {
    id: 'ine-ipc-variacion-anual',
    name: 'Inflación (IPC): variación anual de los precios',
    organism: 'INE',
    connector: 'ine',
    source: { code: 'IPC290750' },
    periodicity: 'mensual',
    unit: '% (tasa de variación anual)',
    categoryId: 'economia',
    definition:
      'Cuánto han cambiado, en porcentaje, los precios de los bienes y servicios que consumen los hogares en España respecto al mismo mes del año anterior. Un 3 % significa que, de media, lo que costaba 100 € hace un año cuesta ahora 103 €.',
    methodology:
      'Índice de Precios de Consumo elaborado por el INE a partir de los precios que recoge cada mes en todo el territorio. Desde enero de 2026 usa la clasificación ECOICOP versión 2 y base 2025; el INE ha mantenido las tasas anuales ya publicadas, por lo que la serie es comparable con años anteriores (comprobado para 2025). El último mes se publica primero como dato adelantado ("avance") y puede corregirse unas semanas después.',
    methodologyUrl: 'https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736176802&idp=1254735976607',
    sourcePage: 'https://www.ine.es/consul/serie.do?s=IPC290750',
    territorialCoverage: 'España',
    historyFrom: '2018-01-01',
    notes: 'Tabla 76125. Serie anterior IPC251856 (base 2021) hasta dic-2025, con tasas idénticas en 2025.',
    comparesWith: {
      id: 'eurostat-ipca-variacion-anual',
      note: 'El IPC (INE) y el IPCA (Eurostat) miden la inflación con métodos distintos: el IPCA sigue reglas comunes de la UE para comparar países. Pueden diferir unas décimas; ninguna cifra es "la correcta".',
    },
  },
  {
    id: 'ine-epa-tasa-paro',
    name: 'Tasa de paro (EPA)',
    organism: 'INE',
    connector: 'ine',
    source: { code: 'EPA452434' },
    periodicity: 'trimestral',
    unit: '% de la población activa',
    categoryId: 'empleo',
    definition:
      'Porcentaje de personas que quieren trabajar, están disponibles y buscan empleo, pero no lo tienen, sobre el total de personas activas (las que trabajan más las que buscan trabajo). Es la cifra oficial de paro en España.',
    methodology:
      'Encuesta de Población Activa del INE, realizada cada trimestre a una muestra de hogares con criterios de la Organización Internacional del Trabajo. Es una estimación con margen de error. La serie elegida no está desestacionalizada: algunas subidas o bajadas se deben a la época del año (turismo, campañas). No es lo mismo que el "paro registrado" en las oficinas de empleo.',
    methodologyUrl: 'https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736176918&idp=1254735976595',
    sourcePage: 'https://www.ine.es/consul/serie.do?s=EPA452434',
    territorialCoverage: 'España',
    historyFrom: '2018-01-01',
    notes: 'Tabla 65334. Comparar con eurostat-tasa-paro-mensual (relación "misma magnitud, otra fuente").',
    comparesWith: {
      id: 'eurostat-tasa-paro-mensual',
      note: 'La EPA del INE es trimestral y sin desestacionalizar; Eurostat publica una estimación mensual desestacionalizada a partir de la EPA y otras fuentes. Por eso las cifras no coinciden exactamente; ninguna es "la correcta".',
    },
  },
  {
    id: 'ine-pib-variacion-anual',
    name: 'Crecimiento de la economía (PIB): variación anual',
    organism: 'INE',
    connector: 'ine',
    source: { code: 'CNTR6654' },
    periodicity: 'trimestral',
    unit: '% (tasa de variación anual)',
    categoryId: 'economia',
    definition:
      'Cuánto ha crecido (o decrecido) el valor de todo lo que produce la economía española en un trimestre, comparado con el mismo trimestre del año anterior, descontando la subida de precios.',
    methodology:
      'Contabilidad Nacional Trimestral del INE, en volumen (sin efecto de los precios) y corregida de efectos estacionales y de calendario. Las primeras cifras son provisionales y el INE las revisa en publicaciones posteriores; AuditaGobierno conserva cada revisión sin borrar la anterior.',
    methodologyUrl: 'https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736164439&idp=1254735576581',
    sourcePage: 'https://www.ine.es/consul/serie.do?s=CNTR6654',
    territorialCoverage: 'España',
    historyFrom: '2018-01-01',
    notes: 'Operación CNTR2010, tabla 67822.',
  },
  {
    id: 'eurostat-tasa-paro-mensual',
    name: 'Tasa de paro mensual (Eurostat)',
    organism: 'Eurostat',
    connector: 'eurostat',
    source: { dataset: 'une_rt_m', filters: { geo: 'ES', s_adj: 'SA', age: 'TOTAL', sex: 'T', unit: 'PC_ACT' } },
    periodicity: 'mensual',
    unit: '% de la población activa',
    categoryId: 'empleo',
    definition:
      'Estimación mensual de la tasa de paro de España elaborada por la oficina estadística de la Unión Europea con criterios comunes para todos los países, lo que permite compararla con el resto de la UE.',
    methodology:
      'Eurostat parte de la EPA y la complementa con otras fuentes para obtener un dato mensual, desestacionalizado (sin los efectos propios de cada época del año). Por eso puede no coincidir con la EPA trimestral del INE: AuditaGobierno muestra ambas cifras y no elige una como "correcta". El último mes puede aparecer sin dato hasta que Eurostat lo publica.',
    methodologyUrl: 'https://ec.europa.eu/eurostat/cache/metadata/en/une_rt_m_esms.htm',
    sourcePage: 'https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table',
    territorialCoverage: 'España',
    historyFrom: '2018-01-01',
    notes: 'Comparar con ine-epa-tasa-paro.',
  },
  {
    id: 'eurostat-ipca-variacion-anual',
    name: 'Inflación armonizada europea (IPCA): variación anual',
    organism: 'Eurostat',
    connector: 'eurostat',
    source: { dataset: 'prc_hicp_minr', filters: { geo: 'ES', coicop18: 'TOTAL', unit: 'RCH_A' } },
    periodicity: 'mensual',
    unit: '% (tasa de variación anual)',
    categoryId: 'economia',
    definition:
      'Variación anual de los precios de consumo en España calculada con el método común de la Unión Europea. Es la medida que usa el Banco Central Europeo para comparar la inflación entre países.',
    methodology:
      'Índice de Precios de Consumo Armonizado, elaborado por el INE y publicado por Eurostat. Tiene diferencias metodológicas con el IPC nacional (documentadas por el INE y Eurostat), por lo que ambas cifras pueden no coincidir. Desde 2026 usa la clasificación ECOICOP versión 2 (conjunto de datos prc_hicp_minr, que sustituye a prc_hicp_manr).',
    methodologyUrl: 'https://ec.europa.eu/eurostat/cache/metadata/en/prc_hicp_esms.htm',
    sourcePage: 'https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table',
    territorialCoverage: 'España',
    historyFrom: '2018-01-01',
    notes: 'Comparar con ine-ipc-variacion-anual.',
  },
  {
    id: 'eurostat-deuda-publica-pib',
    name: 'Deuda pública (% del PIB)',
    organism: 'Eurostat',
    connector: 'eurostat',
    source: { dataset: 'gov_10q_ggdebt', filters: { geo: 'ES', sector: 'S13', na_item: 'GD', unit: 'PC_GDP' } },
    periodicity: 'trimestral',
    unit: '% del PIB',
    categoryId: 'economia',
    definition:
      'Lo que deben todas las administraciones públicas (Estado, comunidades autónomas, ayuntamientos y Seguridad Social), expresado como porcentaje de lo que produce la economía en un año.',
    methodology:
      'Deuda según el Protocolo de Déficit Excesivo de la UE (valor nominal, consolidada entre administraciones), publicada por Eurostat a partir de datos del Banco de España. Los últimos trimestres suelen ser provisionales (marca "p") y pueden revisarse. Incluye la deuda de todas las administraciones, no solo la del Gobierno central.',
    methodologyUrl: 'https://ec.europa.eu/eurostat/cache/metadata/en/gov_10q_ggdebt_esms.htm',
    sourcePage: 'https://ec.europa.eu/eurostat/databrowser/view/gov_10q_ggdebt/default/table',
    territorialCoverage: 'España (todas las administraciones públicas)',
    historyFrom: '2018-01-01',
    notes: 'El Banco de España publica también la deuda PDE (conector pendiente).',
  },
  {
    id: 'mivau-viviendas-terminadas',
    name: 'Viviendas terminadas (libres y protegidas)',
    organism: 'Ministerio de Vivienda',
    connector: 'mivau',
    source: { tables: ['32101000', '31205000'] },
    periodicity: 'mensual',
    unit: 'viviendas',
    categoryId: 'vivienda',
    definition:
      'Número de viviendas nuevas terminadas cada mes en España, sumando las libres y las protegidas. Es el dato con el que se mide el compromiso de construir un millón de viviendas.',
    methodology:
      'Suma de dos series del Ministerio de Vivienda y Agenda Urbana, la misma que publica el propio Ministerio como total de viviendas terminadas (comprobado: 100.980 en 2024). Viviendas libres terminadas: ESTIMACIÓN del Ministerio a partir de los visados de dirección de obra de los colegios de arquitectos técnicos (no es un recuento directo). Viviendas protegidas: calificaciones definitivas de los planes estatales y autonómicos (el acto administrativo que se concede al terminar la obra). Las cifras se publican con varios meses de retraso y el Ministerio puede revisarlas; AuditaGobierno conserva cada versión. Incluye toda la vivienda terminada, pública y privada: no toda puede atribuirse a la acción del Gobierno.',
    methodologyUrl: 'https://www.mivau.gob.es/recursos_mfom/comodin/recursos/2025-02_metodologia_vivienda_libre.pdf',
    sourcePage: 'https://boletinestadistico.transportes.gob.es/2?nivel=2&orden=32000000',
    territorialCoverage: 'España',
    historyFrom: '2018-01-01',
    notes: 'Tablas 3.2 (32101000.xls, libres terminadas, estimadas) y 1.6 (31205000.xls, protegidas, calificaciones definitivas). Metodología de la protegida: …/2025-02_metodologia_vivienda_protegida.pdf. www.mivau.gob.es bloquea clientes automáticos; los ficheros se leen del CDN del boletín.',
  },
  {
    id: 'mivau-viviendas-libres-iniciadas',
    name: 'Viviendas libres iniciadas',
    organism: 'Ministerio de Vivienda',
    connector: 'mivau',
    source: { tables: ['32100500'] },
    periodicity: 'mensual',
    unit: 'viviendas',
    categoryId: 'vivienda',
    definition:
      'Número de viviendas libres (no protegidas) que empiezan a construirse cada mes en España. Sirve de contexto: las viviendas iniciadas hoy serán las terminadas dentro de uno o dos años.',
    methodology:
      'ESTIMACIÓN del Ministerio de Vivienda y Agenda Urbana a partir de los visados de dirección de obra nueva de los colegios de arquitectos técnicos. No incluye la vivienda protegida. Se publica con varios meses de retraso y puede revisarse. Solo es contexto: el compromiso se mide con las viviendas terminadas (metodología del compromiso PP-VIV-0001).',
    methodologyUrl: 'https://www.mivau.gob.es/recursos_mfom/comodin/recursos/2025-02_metodologia_vivienda_libre.pdf',
    sourcePage: 'https://boletinestadistico.transportes.gob.es/2?nivel=2&orden=32000000',
    territorialCoverage: 'España',
    historyFrom: '2018-01-01',
    notes: 'Tabla 3.1 (32100500.xls), estimada.',
  },
];
