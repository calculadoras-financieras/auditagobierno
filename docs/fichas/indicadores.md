# Fichas metodológicas de indicadores

> Documento generado automáticamente desde `packages/connectors/src/catalog.ts`. No editar a mano.
> Cada ficha debe ser **aprobada por el propietario** antes de que el sistema capture y publique sus datos.

| # | Indicador | Organismo | Periodicidad | Unidad |
|---|---|---|---|---|
| 1 | Inflación (IPC): variación anual de los precios | INE | mensual | % (tasa de variación anual) |
| 2 | Tasa de paro (EPA) | INE | trimestral | % de la población activa |
| 3 | Crecimiento de la economía (PIB): variación anual | INE | trimestral | % (tasa de variación anual) |
| 4 | Tasa de paro mensual (Eurostat) | Eurostat | mensual | % de la población activa |
| 5 | Inflación armonizada europea (IPCA): variación anual | Eurostat | mensual | % (tasa de variación anual) |
| 6 | Deuda pública (% del PIB) | Eurostat | trimestral | % del PIB |
| 7 | Viviendas terminadas (libres y protegidas) | Ministerio de Vivienda | mensual | viviendas |
| 8 | Viviendas libres iniciadas | Ministerio de Vivienda | mensual | viviendas |

## 1. Inflación (IPC): variación anual de los precios

- **Identificador:** `ine-ipc-variacion-anual`
- **Organismo:** INE · **Serie:** `IPC290750`
- **Periodicidad:** mensual · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://www.ine.es/consul/serie.do?s=IPC290750
- **Metodología oficial:** https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736176802&idp=1254735976607

**Qué mide.** Cuánto han cambiado, en porcentaje, los precios de los bienes y servicios que consumen los hogares en España respecto al mismo mes del año anterior. Un 3 % significa que, de media, lo que costaba 100 € hace un año cuesta ahora 103 €.

**Cómo se elabora y limitaciones.** Índice de Precios de Consumo elaborado por el INE a partir de los precios que recoge cada mes en todo el territorio. Desde enero de 2026 usa la clasificación ECOICOP versión 2 y base 2025; el INE ha mantenido las tasas anuales ya publicadas, por lo que la serie es comparable con años anteriores (comprobado para 2025). El último mes se publica primero como dato adelantado ("avance") y puede corregirse unas semanas después.

**Comparación con otro organismo** (`eurostat-ipca-variacion-anual`). El IPC (INE) y el IPCA (Eurostat) miden la inflación con métodos distintos: el IPCA sigue reglas comunes de la UE para comparar países. Pueden diferir unas décimas; ninguna cifra es "la correcta".

*Nota interna:* Tabla 76125. Serie anterior IPC251856 (base 2021) hasta dic-2025, con tasas idénticas en 2025.

## 2. Tasa de paro (EPA)

- **Identificador:** `ine-epa-tasa-paro`
- **Organismo:** INE · **Serie:** `EPA452434`
- **Periodicidad:** trimestral · **Unidad:** % de la población activa · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://www.ine.es/consul/serie.do?s=EPA452434
- **Metodología oficial:** https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736176918&idp=1254735976595

**Qué mide.** Porcentaje de personas que quieren trabajar, están disponibles y buscan empleo, pero no lo tienen, sobre el total de personas activas (las que trabajan más las que buscan trabajo). Es la cifra oficial de paro en España.

**Cómo se elabora y limitaciones.** Encuesta de Población Activa del INE, realizada cada trimestre a una muestra de hogares con criterios de la Organización Internacional del Trabajo. Es una estimación con margen de error. La serie elegida no está desestacionalizada: algunas subidas o bajadas se deben a la época del año (turismo, campañas). No es lo mismo que el "paro registrado" en las oficinas de empleo.

**Comparación con otro organismo** (`eurostat-tasa-paro-mensual`). La EPA del INE es trimestral y sin desestacionalizar; Eurostat publica una estimación mensual desestacionalizada a partir de la EPA y otras fuentes. Por eso las cifras no coinciden exactamente; ninguna es "la correcta".

*Nota interna:* Tabla 65334. Comparar con eurostat-tasa-paro-mensual (relación "misma magnitud, otra fuente").

## 3. Crecimiento de la economía (PIB): variación anual

- **Identificador:** `ine-pib-variacion-anual`
- **Organismo:** INE · **Serie:** `CNTR6654`
- **Periodicidad:** trimestral · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://www.ine.es/consul/serie.do?s=CNTR6654
- **Metodología oficial:** https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736164439&idp=1254735576581

**Qué mide.** Cuánto ha crecido (o decrecido) el valor de todo lo que produce la economía española en un trimestre, comparado con el mismo trimestre del año anterior, descontando la subida de precios.

**Cómo se elabora y limitaciones.** Contabilidad Nacional Trimestral del INE, en volumen (sin efecto de los precios) y corregida de efectos estacionales y de calendario. Las primeras cifras son provisionales y el INE las revisa en publicaciones posteriores; AuditaGobierno conserva cada revisión sin borrar la anterior.

*Nota interna:* Operación CNTR2010, tabla 67822.

## 4. Tasa de paro mensual (Eurostat)

- **Identificador:** `eurostat-tasa-paro-mensual`
- **Organismo:** Eurostat · **Serie:** `une_rt_m?age=TOTAL&geo=ES&s_adj=SA&sex=T&unit=PC_ACT`
- **Periodicidad:** mensual · **Unidad:** % de la población activa · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/une_rt_m_esms.htm

**Qué mide.** Estimación mensual de la tasa de paro de España elaborada por la oficina estadística de la Unión Europea con criterios comunes para todos los países, lo que permite compararla con el resto de la UE.

**Cómo se elabora y limitaciones.** Eurostat parte de la EPA y la complementa con otras fuentes para obtener un dato mensual, desestacionalizado (sin los efectos propios de cada época del año). Por eso puede no coincidir con la EPA trimestral del INE: AuditaGobierno muestra ambas cifras y no elige una como "correcta". El último mes puede aparecer sin dato hasta que Eurostat lo publica.

*Nota interna:* Comparar con ine-epa-tasa-paro.

## 5. Inflación armonizada europea (IPCA): variación anual

- **Identificador:** `eurostat-ipca-variacion-anual`
- **Organismo:** Eurostat · **Serie:** `prc_hicp_minr?coicop18=TOTAL&geo=ES&unit=RCH_A`
- **Periodicidad:** mensual · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/prc_hicp_esms.htm

**Qué mide.** Variación anual de los precios de consumo en España calculada con el método común de la Unión Europea. Es la medida que usa el Banco Central Europeo para comparar la inflación entre países.

**Cómo se elabora y limitaciones.** Índice de Precios de Consumo Armonizado, elaborado por el INE y publicado por Eurostat. Tiene diferencias metodológicas con el IPC nacional (documentadas por el INE y Eurostat), por lo que ambas cifras pueden no coincidir. Desde 2026 usa la clasificación ECOICOP versión 2 (conjunto de datos prc_hicp_minr, que sustituye a prc_hicp_manr).

*Nota interna:* Comparar con ine-ipc-variacion-anual.

## 6. Deuda pública (% del PIB)

- **Identificador:** `eurostat-deuda-publica-pib`
- **Organismo:** Eurostat · **Serie:** `gov_10q_ggdebt?geo=ES&na_item=GD&sector=S13&unit=PC_GDP`
- **Periodicidad:** trimestral · **Unidad:** % del PIB · **Cobertura:** España (todas las administraciones públicas)
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/gov_10q_ggdebt/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/gov_10q_ggdebt_esms.htm

**Qué mide.** Lo que deben todas las administraciones públicas (Estado, comunidades autónomas, ayuntamientos y Seguridad Social), expresado como porcentaje de lo que produce la economía en un año.

**Cómo se elabora y limitaciones.** Deuda según el Protocolo de Déficit Excesivo de la UE (valor nominal, consolidada entre administraciones), publicada por Eurostat a partir de datos del Banco de España. Los últimos trimestres suelen ser provisionales (marca "p") y pueden revisarse. Incluye la deuda de todas las administraciones, no solo la del Gobierno central.

*Nota interna:* El Banco de España publica también la deuda PDE (conector pendiente).

## 7. Viviendas terminadas (libres y protegidas)

- **Identificador:** `mivau-viviendas-terminadas`
- **Organismo:** Ministerio de Vivienda · **Serie:** `32101000+31205000`
- **Periodicidad:** mensual · **Unidad:** viviendas · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://boletinestadistico.transportes.gob.es/2?nivel=2&orden=32000000
- **Metodología oficial:** https://www.mivau.gob.es/recursos_mfom/comodin/recursos/2025-02_metodologia_vivienda_libre.pdf

**Qué mide.** Número de viviendas nuevas terminadas cada mes en España, sumando las libres y las protegidas. Es el dato con el que se mide el compromiso de construir un millón de viviendas.

**Cómo se elabora y limitaciones.** Suma de dos series del Ministerio de Vivienda y Agenda Urbana, la misma que publica el propio Ministerio como total de viviendas terminadas (comprobado: 100.980 en 2024). Viviendas libres terminadas: ESTIMACIÓN del Ministerio a partir de los visados de dirección de obra de los colegios de arquitectos técnicos (no es un recuento directo). Viviendas protegidas: calificaciones definitivas de los planes estatales y autonómicos (el acto administrativo que se concede al terminar la obra). Las cifras se publican con varios meses de retraso y el Ministerio puede revisarlas; AuditaGobierno conserva cada versión. Incluye toda la vivienda terminada, pública y privada: no toda puede atribuirse a la acción del Gobierno.

*Nota interna:* Tablas 3.2 (32101000.xls, libres terminadas, estimadas) y 1.6 (31205000.xls, protegidas, calificaciones definitivas). Metodología de la protegida: …/2025-02_metodologia_vivienda_protegida.pdf. www.mivau.gob.es bloquea clientes automáticos; los ficheros se leen del CDN del boletín.

## 8. Viviendas libres iniciadas

- **Identificador:** `mivau-viviendas-libres-iniciadas`
- **Organismo:** Ministerio de Vivienda · **Serie:** `32100500`
- **Periodicidad:** mensual · **Unidad:** viviendas · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://boletinestadistico.transportes.gob.es/2?nivel=2&orden=32000000
- **Metodología oficial:** https://www.mivau.gob.es/recursos_mfom/comodin/recursos/2025-02_metodologia_vivienda_libre.pdf

**Qué mide.** Número de viviendas libres (no protegidas) que empiezan a construirse cada mes en España. Sirve de contexto: las viviendas iniciadas hoy serán las terminadas dentro de uno o dos años.

**Cómo se elabora y limitaciones.** ESTIMACIÓN del Ministerio de Vivienda y Agenda Urbana a partir de los visados de dirección de obra nueva de los colegios de arquitectos técnicos. No incluye la vivienda protegida. Se publica con varios meses de retraso y puede revisarse. Solo es contexto: el compromiso se mide con las viviendas terminadas (metodología del compromiso PP-VIV-0001).

*Nota interna:* Tabla 3.1 (32100500.xls), estimada.

## Avisos que acompañarán siempre a estos datos

- La evolución de un indicador no demuestra por sí sola que el Gobierno sea responsable del resultado.
- Cuando dos organismos miden lo mismo (paro EPA/Eurostat, IPC/IPCA) se muestran ambas cifras; ninguna se presenta como "la correcta".
- Los datos provisionales o adelantados se marcan como tales y sus revisiones se conservan.
