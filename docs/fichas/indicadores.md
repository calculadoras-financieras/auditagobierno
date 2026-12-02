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
| 9 | Precio de la vivienda: variación anual | Eurostat | trimestral | % (tasa de variación anual) |
| 10 | Hogares con sobrecarga por el coste de la vivienda | Eurostat | anual | % de la población |
| 11 | Desigualdad de la renta (índice de Gini) | Eurostat | anual | índice (0 = igualdad total; 100 = desigualdad máxima) |
| 12 | Desigualdad: renta del 20 % más rico frente al 20 % más pobre | Eurostat | anual | veces |
| 13 | Población en riesgo de pobreza o exclusión social (AROPE) | Eurostat | anual | % de la población |
| 14 | Menores de 18 años en riesgo de pobreza o exclusión social | Eurostat | anual | % de los menores de 18 años |
| 15 | Paro juvenil (menores de 25 años) | Eurostat | mensual | % de la población activa menor de 25 años |
| 16 | Tasa de empleo (20 a 64 años) | Eurostat | anual | % de la población de 20 a 64 años |
| 17 | Asalariados con contrato temporal | Eurostat | anual | % de los asalariados de 15 a 64 años |
| 18 | Llegada de inmigrantes a España (al año) | Eurostat | anual | personas |
| 19 | Solicitudes de asilo en España (al mes) | Eurostat | mensual | personas |
| 20 | Abandono temprano de la educación y la formación | Eurostat | anual | % de los jóvenes de 18 a 24 años |
| 21 | Déficit (o superávit) de las administraciones públicas (% del PIB) | Eurostat | anual | % del PIB (negativo = déficit) |
| 22 | Renta por habitante (PIB per cápita en términos reales) | Eurostat | anual | euros por habitante (precios de 2020) |
| 23 | Presión fiscal (impuestos y cotizaciones, % del PIB) | Eurostat | anual | % del PIB |
| 24 | Precio de la electricidad para los hogares (con impuestos) | Eurostat | semestral | euros por kWh |
| 25 | Precio de los alimentos: variación anual | Eurostat | mensual | % (tasa de variación anual) |
| 26 | Precio del alquiler de vivienda: variación anual | Eurostat | mensual | % (tasa de variación anual) |
| 27 | Precio de la electricidad: variación anual | Eurostat | mensual | % (tasa de variación anual) |
| 28 | Precio de los carburantes: variación anual | Eurostat | mensual | % (tasa de variación anual) |
| 29 | Inflación subyacente (sin energía ni alimentos) | Eurostat | mensual | % (tasa de variación anual) |
| 30 | Salarios por hora trabajada: variación anual | Eurostat | trimestral | % (tasa de variación anual) |
| 31 | Afiliados a la Seguridad Social (media mensual) | Seguridad Social | mensual | personas |
| 32 | Afiliados extranjeros a la Seguridad Social (media mensual) | Seguridad Social | mensual | personas |
| 33 | Paro registrado en las oficinas de empleo | SEPE | mensual | personas |
| 34 | Producción industrial: variación anual | INE | mensual | % (tasa de variación anual) |
| 35 | Compraventa de viviendas (número al mes) | INE | mensual | viviendas |
| 36 | Hipotecas sobre viviendas (número al mes) | INE | mensual | hipotecas |
| 37 | Trámites con la Administración por internet | Eurostat | anual | % de la población |
| 38 | Empresas que usan inteligencia artificial | Eurostat | anual | % de las empresas |
| 39 | Especialistas en tecnologías de la información (% del empleo) | Eurostat | anual | % del empleo |
| 40 | Pacientes en lista de espera para una operación | Ministerio de Sanidad | semestral | pacientes |
| 41 | Tiempo medio de espera para una operación | Ministerio de Sanidad | semestral | días |
| 42 | Pacientes que llevan más de 6 meses esperando una operación | Ministerio de Sanidad | semestral | % de los pacientes en espera |
| 43 | Trabajadores autónomos afiliados a la Seguridad Social (media mensual) | Seguridad Social | mensual | personas |
| 44 | Jóvenes que ni estudian ni trabajan (15 a 29 años) | Eurostat | anual | % de los jóvenes de 15 a 29 años |
| 45 | Paro de larga duración (más de un año buscando empleo) | Eurostat | trimestral | % de la población activa |
| 46 | Personas que no reciben la atención médica que necesitan por las listas de espera | Eurostat | anual | % de la población de 16 años o más |
| 47 | Poder adquisitivo de los hogares (renta disponible real por habitante) | Eurostat | trimestral | índice (2010 = 100) |
| 48 | Salario medio por trabajador y mes | INE | trimestral | euros al mes |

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

**Cómo se elabora y limitaciones.** Suma de dos series del Ministerio de Vivienda y Agenda Urbana, la misma que publica el propio Ministerio como total de viviendas terminadas (comprobado: 100.980 en 2024). Viviendas libres terminadas: ESTIMACIÓN del propio Ministerio, no un recuento directo (el método se explica en su metodología oficial, enlazada). Viviendas protegidas: calificaciones definitivas de los planes estatales y autonómicos (el acto administrativo que se concede al terminar la obra). Las cifras se publican con varios meses de retraso y el Ministerio puede revisarlas; AuditaGobierno conserva cada versión. Incluye toda la vivienda terminada, pública y privada: no toda puede atribuirse a la acción del Gobierno.

*Nota interna:* Tablas 3.2 (32101000.xls, libres terminadas, estimadas) y 1.6 (31205000.xls, protegidas, calificaciones definitivas). Metodología de la protegida: …/2025-02_metodologia_vivienda_protegida.pdf. www.mivau.gob.es bloquea clientes automáticos; los ficheros se leen del CDN del boletín.

## 8. Viviendas libres iniciadas

- **Identificador:** `mivau-viviendas-libres-iniciadas`
- **Organismo:** Ministerio de Vivienda · **Serie:** `32100500`
- **Periodicidad:** mensual · **Unidad:** viviendas · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://boletinestadistico.transportes.gob.es/2?nivel=2&orden=32000000
- **Metodología oficial:** https://www.mivau.gob.es/recursos_mfom/comodin/recursos/2025-02_metodologia_vivienda_libre.pdf

**Qué mide.** Número de viviendas libres (no protegidas) que empiezan a construirse cada mes en España. Sirve de contexto: las viviendas iniciadas hoy serán las terminadas dentro de uno o dos años.

**Cómo se elabora y limitaciones.** ESTIMACIÓN del propio Ministerio de Vivienda y Agenda Urbana, no un recuento directo (el método se explica en su metodología oficial, enlazada). No incluye la vivienda protegida. Se publica con varios meses de retraso y puede revisarse. Solo es contexto: el compromiso se mide con las viviendas terminadas (metodología del compromiso PP-VIV-0001).

*Nota interna:* Tabla 3.1 (32100500.xls), estimada.

## 9. Precio de la vivienda: variación anual

- **Identificador:** `eurostat-precio-vivienda-variacion-anual`
- **Organismo:** Eurostat · **Serie:** `prc_hpi_q?geo=ES&purchase=TOTAL&unit=RCH_A`
- **Periodicidad:** trimestral · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2015-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/prc_hpi_q/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/databrowser/product/page/PRC_HPI_Q

**Qué mide.** Cuánto ha cambiado el precio de las viviendas compradas en España (nuevas y usadas) respecto al mismo trimestre del año anterior.

**Cómo se elabora y limitaciones.** Índice de Precios de Vivienda elaborado por el INE con las compraventas registradas por los notarios y difundido por Eurostat con el método común europeo. Mide precios de compraventa, no de alquiler. Los últimos trimestres pueden revisarse.

*Nota interna:* Eurostat prc_hpi_q, purchase=TOTAL, unit=RCH_A. Comprobado el 02-12-2026 (2026-Q2 = 12,1).

## 10. Hogares con sobrecarga por el coste de la vivienda

- **Identificador:** `eurostat-sobrecarga-coste-vivienda`
- **Organismo:** Eurostat · **Serie:** `ilc_lvho07a?age=TOTAL&geo=ES&rskpovth=TOTAL&sex=T&unit=PC`
- **Periodicidad:** anual · **Unidad:** % de la población · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/ilc_lvho07a/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm

**Qué mide.** Porcentaje de personas que viven en hogares que dedican más del 40 % de su renta disponible a los gastos de la vivienda (alquiler o hipoteca, suministros, comunidad…).

**Cómo se elabora y limitaciones.** Indicador europeo de la Encuesta de Condiciones de Vida. Procede de la Encuesta de Condiciones de Vida (en España la elabora el INE con el método común europeo). El dato de cada año se refiere, en parte, a los ingresos del año anterior.

*Nota interna:* Eurostat ilc_lvho07a. Comprobado el 02-12-2026 (2025 = 7,2).

## 11. Desigualdad de la renta (índice de Gini)

- **Identificador:** `eurostat-desigualdad-gini`
- **Organismo:** Eurostat · **Serie:** `ilc_di12?age=TOTAL&geo=ES&statinfo=GINI_HND`
- **Periodicidad:** anual · **Unidad:** índice (0 = igualdad total; 100 = desigualdad máxima) · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/ilc_di12/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm

**Qué mide.** Mide cómo se reparte la renta disponible entre la población: 0 significaría que todos tienen la misma renta y 100 que una sola persona lo tiene todo. Cuanto más bajo, más igualitario.

**Cómo se elabora y limitaciones.** Índice de Gini de la renta disponible equivalente (ajustada al tamaño del hogar). Procede de la Encuesta de Condiciones de Vida (en España la elabora el INE con el método común europeo). El dato de cada año se refiere, en parte, a los ingresos del año anterior.

*Nota interna:* Eurostat ilc_di12, statinfo=GINI_HND. Comprobado el 02-12-2026 (2025 = 30,8).

## 12. Desigualdad: renta del 20 % más rico frente al 20 % más pobre

- **Identificador:** `eurostat-desigualdad-s80s20`
- **Organismo:** Eurostat · **Serie:** `ilc_di11?age=TOTAL&geo=ES&sex=T&unit=RAT`
- **Periodicidad:** anual · **Unidad:** veces · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/ilc_di11/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm

**Qué mide.** Cuántas veces es mayor la renta total del 20 % de la población con más ingresos que la del 20 % con menos ingresos.

**Cómo se elabora y limitaciones.** Ratio S80/S20 de la renta disponible equivalente. Procede de la Encuesta de Condiciones de Vida (en España la elabora el INE con el método común europeo). El dato de cada año se refiere, en parte, a los ingresos del año anterior.

*Nota interna:* Eurostat ilc_di11, unit=RAT. Comprobado el 02-12-2026 (2025 = 5,24).

## 13. Población en riesgo de pobreza o exclusión social (AROPE)

- **Identificador:** `eurostat-riesgo-pobreza-exclusion`
- **Organismo:** Eurostat · **Serie:** `ilc_peps01n?age=TOTAL&geo=ES&sex=T&unit=PC`
- **Periodicidad:** anual · **Unidad:** % de la población · **Cobertura:** España
- **Histórico que se cargará:** desde 2015-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/ilc_peps01n/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm

**Qué mide.** Porcentaje de personas en riesgo de pobreza (ingresos bajos), con carencia material y social severa o que viven en hogares con muy poco empleo. Es el indicador europeo de referencia para la pobreza.

**Cómo se elabora y limitaciones.** Tasa AROPE con la definición europea vigente desde 2021 (estrategia 2030). Procede de la Encuesta de Condiciones de Vida (en España la elabora el INE con el método común europeo). El dato de cada año se refiere, en parte, a los ingresos del año anterior.

*Nota interna:* Eurostat ilc_peps01n (nueva definición). Comprobado el 02-12-2026 (2025 = 25,7).

## 14. Menores de 18 años en riesgo de pobreza o exclusión social

- **Identificador:** `eurostat-riesgo-pobreza-menores`
- **Organismo:** Eurostat · **Serie:** `ilc_peps01n?age=Y_LT18&geo=ES&sex=T&unit=PC`
- **Periodicidad:** anual · **Unidad:** % de los menores de 18 años · **Cobertura:** España
- **Histórico que se cargará:** desde 2015-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/ilc_peps01n/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm

**Qué mide.** Porcentaje de niños y adolescentes menores de 18 años en riesgo de pobreza o exclusión social (indicador AROPE).

**Cómo se elabora y limitaciones.** Tasa AROPE de los menores de 18 años, definición europea vigente desde 2021. Procede de la Encuesta de Condiciones de Vida (en España la elabora el INE con el método común europeo). El dato de cada año se refiere, en parte, a los ingresos del año anterior.

*Nota interna:* Eurostat ilc_peps01n, age=Y_LT18. Comprobado el 02-12-2026 (2025 = 33,8). Relacionado con PP-SOC-0006.

## 15. Paro juvenil (menores de 25 años)

- **Identificador:** `eurostat-paro-juvenil-mensual`
- **Organismo:** Eurostat · **Serie:** `une_rt_m?age=Y_LT25&geo=ES&s_adj=SA&sex=T&unit=PC_ACT`
- **Periodicidad:** mensual · **Unidad:** % de la población activa menor de 25 años · **Cobertura:** España
- **Histórico que se cargará:** desde 2015-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/une_rt_m_esms.htm

**Qué mide.** Porcentaje de jóvenes menores de 25 años que buscan empleo y no lo encuentran, sobre el total de jóvenes de esa edad que trabajan o buscan trabajo.

**Cómo se elabora y limitaciones.** Estimación mensual desestacionalizada de Eurostat a partir de la Encuesta de Población Activa del INE y otras fuentes. Puede no coincidir con la EPA trimestral; el último mes puede revisarse.

*Nota interna:* Eurostat une_rt_m, age=Y_LT25. Comprobado el 02-12-2026 (2026-09 = 22,8).

## 16. Tasa de empleo (20 a 64 años)

- **Identificador:** `eurostat-tasa-empleo-20-64`
- **Organismo:** Eurostat · **Serie:** `lfsi_emp_a?age=Y20-64&geo=ES&indic_em=EMP_LFS&sex=T&unit=PC_POP`
- **Periodicidad:** anual · **Unidad:** % de la población de 20 a 64 años · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/lfsi_emp_a/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/lfsi_esms.htm

**Qué mide.** Porcentaje de personas de 20 a 64 años que tienen un empleo. Es el indicador europeo de referencia del mercado de trabajo.

**Cómo se elabora y limitaciones.** Encuesta de Población Activa (INE) con el método común europeo, media anual.

*Nota interna:* Eurostat lfsi_emp_a. Comprobado el 02-12-2026 (2025 = 72,4).

## 17. Asalariados con contrato temporal

- **Identificador:** `eurostat-temporalidad`
- **Organismo:** Eurostat · **Serie:** `lfsi_pt_a?age=Y15-64&geo=ES&sex=T&unit=PC_SAL&wstatus=EMP_TEMP`
- **Periodicidad:** anual · **Unidad:** % de los asalariados de 15 a 64 años · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/lfsi_pt_a/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/lfsi_esms.htm

**Qué mide.** Porcentaje de trabajadores por cuenta ajena de 15 a 64 años que tienen un contrato temporal.

**Cómo se elabora y limitaciones.** Encuesta de Población Activa (INE) con el método común europeo, media anual. Los fijos discontinuos cuentan como indefinidos.

*Nota interna:* Eurostat lfsi_pt_a, wstatus=EMP_TEMP, unit=PC_SAL. Comprobado el 02-12-2026 (2025 = 15,4).

## 18. Llegada de inmigrantes a España (al año)

- **Identificador:** `eurostat-inmigracion-anual`
- **Organismo:** Eurostat · **Serie:** `migr_imm1ctz?age=TOTAL&agedef=COMPLET&citizen=TOTAL&geo=ES&sex=T&unit=NR`
- **Periodicidad:** anual · **Unidad:** personas · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/migr_imm1ctz/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/migr_immi_esms.htm

**Qué mide.** Número de personas que se establecen en España cada año procedentes del extranjero (de cualquier nacionalidad, incluidos españoles que regresan).

**Cómo se elabora y limitaciones.** Estadística de migraciones del INE difundida por Eurostat. Cuenta cambios de residencia registrados, no entradas irregulares en la frontera. Se publica con más de un año de retraso.

*Nota interna:* Eurostat migr_imm1ctz. Comprobado el 02-12-2026 (2024 = 1.288.562).

## 19. Solicitudes de asilo en España (al mes)

- **Identificador:** `eurostat-solicitudes-asilo-mensual`
- **Organismo:** Eurostat · **Serie:** `migr_asyappctzm?age=TOTAL&applicant=TOTAL&citizen=TOTAL&geo=ES&sex=T&unit=PER`
- **Periodicidad:** mensual · **Unidad:** personas · **Cobertura:** España
- **Histórico que se cargará:** desde 2015-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/migr_asyappctzm/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/migr_asyapp_esms.htm

**Qué mide.** Número de personas que solicitan protección internacional (asilo) en España cada mes.

**Cómo se elabora y limitaciones.** Datos del Ministerio del Interior difundidos por Eurostat. Incluye primeras solicitudes y posteriores. Los datos se redondean y pueden revisarse.

*Nota interna:* Eurostat migr_asyappctzm, applicant=TOTAL. Comprobado el 02-12-2026 (2026-08 = 3.045). Relacionado con PP-INM-0007.

## 20. Abandono temprano de la educación y la formación

- **Identificador:** `eurostat-abandono-escolar`
- **Organismo:** Eurostat · **Serie:** `edat_lfse_14?age=Y18-24&geo=ES&sex=T&unit=PC&wstatus=POP`
- **Periodicidad:** anual · **Unidad:** % de los jóvenes de 18 a 24 años · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/edat_lfse_14/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/edat1_esms.htm

**Qué mide.** Porcentaje de jóvenes de 18 a 24 años que, como mucho, han terminado la ESO y no siguen estudiando ni formándose.

**Cómo se elabora y limitaciones.** Encuesta de Población Activa (INE) con el método común europeo, media anual.

*Nota interna:* Eurostat edat_lfse_14. Comprobado el 02-12-2026 (2025 = 12,8).

## 21. Déficit (o superávit) de las administraciones públicas (% del PIB)

- **Identificador:** `eurostat-deficit-publico-pib`
- **Organismo:** Eurostat · **Serie:** `gov_10dd_edpt1?geo=ES&na_item=B9&sector=S13&unit=PC_GDP`
- **Periodicidad:** anual · **Unidad:** % del PIB (negativo = déficit) · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/gov_10dd_edpt1/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/databrowser/product/page/GOV_10DD_EDPT1

**Qué mide.** Diferencia entre lo que ingresan y lo que gastan todas las administraciones públicas en un año, en porcentaje del PIB. Un valor negativo es déficit.

**Cómo se elabora y limitaciones.** Notificación del procedimiento de déficit excesivo que España envía a la Comisión Europea. Incluye Estado, comunidades autónomas, ayuntamientos y Seguridad Social. Puede revisarse.

*Nota interna:* Eurostat gov_10dd_edpt1, na_item=B9. Comprobado el 02-12-2026 (2025 = -2,4).

## 22. Renta por habitante (PIB per cápita en términos reales)

- **Identificador:** `eurostat-pib-per-capita`
- **Organismo:** Eurostat · **Serie:** `sdg_08_10?geo=ES&na_item=B1GQ&unit=CLV20_EUR_HAB`
- **Periodicidad:** anual · **Unidad:** euros por habitante (precios de 2020) · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/sdg_08_10/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/nama10_esms.htm

**Qué mide.** Producto interior bruto dividido entre la población, descontando la inflación (a precios de 2020). Sirve para ver si la economía crece más o menos que la población.

**Cómo se elabora y limitaciones.** Contabilidad Nacional (INE) con el método común europeo. Los últimos años pueden revisarse.

*Nota interna:* Eurostat sdg_08_10, unit=CLV20_EUR_HAB. Comprobado el 02-12-2026 (2025 = 28.260).

## 23. Presión fiscal (impuestos y cotizaciones, % del PIB)

- **Identificador:** `eurostat-presion-fiscal`
- **Organismo:** Eurostat · **Serie:** `gov_10a_taxag?geo=ES&na_item=D2_D5_D91_D61_M_D995&sector=S13_S212&unit=PC_GDP`
- **Periodicidad:** anual · **Unidad:** % del PIB · **Cobertura:** España
- **Histórico que se cargará:** desde 2010-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/gov_10a_taxag/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/gov_10a_taxag_esms.htm

**Qué mide.** Total de impuestos y cotizaciones sociales que recaudan las administraciones públicas, en porcentaje del PIB.

**Cómo se elabora y limitaciones.** Estadística de ingresos fiscales de Eurostat con el método común europeo (incluye las cotizaciones sociales y descuenta lo que se estima que no se cobrará).

*Nota interna:* Eurostat gov_10a_taxag. Comprobado el 02-12-2026 (2025 = 38,1).

## 24. Precio de la electricidad para los hogares (con impuestos)

- **Identificador:** `eurostat-precio-electricidad-hogares`
- **Organismo:** Eurostat · **Serie:** `nrg_pc_204?currency=EUR&geo=ES&nrg_cons=KWH2500-4999&siec=E7000&tax=I_TAX&unit=KWH`
- **Periodicidad:** semestral · **Unidad:** euros por kWh · **Cobertura:** España
- **Histórico que se cargará:** desde 2015-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_204/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/databrowser/product/page/NRG_PC_204

**Qué mide.** Precio medio que pagan los hogares por cada kilovatio hora de electricidad, con todos los impuestos, para un consumo anual típico de 2.500 a 5.000 kWh.

**Cómo se elabora y limitaciones.** Estadística semestral de precios de la energía de Eurostat a partir de los datos que envía España. Se refiere a la banda de consumo DC (la habitual de un hogar).

*Nota interna:* Eurostat nrg_pc_204, banda DC, I_TAX, EUR. Comprobado el 02-12-2026 (2026-S1 = 0,2509).

## 25. Precio de los alimentos: variación anual

- **Identificador:** `eurostat-ipca-alimentos`
- **Organismo:** Eurostat · **Serie:** `prc_hicp_minr?coicop18=CP011&geo=ES&unit=RCH_A`
- **Periodicidad:** mensual · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/prc_hicp_esms.htm

**Qué mide.** Cuánto han subido o bajado, en porcentaje, los precios de los alimentos en España respecto al mismo mes del año anterior.

**Cómo se elabora y limitaciones.** Índice de Precios de Consumo Armonizado (IPCA) que el INE elabora para Eurostat con el método común europeo. El último mes puede ser un dato adelantado y revisarse.

*Nota interna:* Eurostat prc_hicp_minr, CP011. Comprobado el 02-12-2026 (2026-10 = 2,6). Relacionado con PP-FIS-0012 (IVA 0 % de los alimentos básicos).

## 26. Precio del alquiler de vivienda: variación anual

- **Identificador:** `eurostat-ipca-alquiler`
- **Organismo:** Eurostat · **Serie:** `prc_hicp_minr?coicop18=CP0411&geo=ES&unit=RCH_A`
- **Periodicidad:** mensual · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/prc_hicp_esms.htm

**Qué mide.** Cuánto han cambiado, en porcentaje, los alquileres que pagan los inquilinos por su vivienda habitual respecto al mismo mes del año anterior.

**Cómo se elabora y limitaciones.** Índice de Precios de Consumo Armonizado (IPCA) que el INE elabora para Eurostat con el método común europeo. El último mes puede ser un dato adelantado y revisarse. Incluye todos los contratos de alquiler en vigor, no solo los nuevos.

*Nota interna:* Eurostat prc_hicp_minr, CP0411. Comprobado el 02-12-2026 (2026-10 = 2,7).

## 27. Precio de la electricidad: variación anual

- **Identificador:** `eurostat-ipca-electricidad`
- **Organismo:** Eurostat · **Serie:** `prc_hicp_minr?coicop18=CP0451&geo=ES&unit=RCH_A`
- **Periodicidad:** mensual · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/prc_hicp_esms.htm

**Qué mide.** Cuánto ha cambiado, en porcentaje, el precio de la electricidad que pagan los hogares respecto al mismo mes del año anterior (con impuestos).

**Cómo se elabora y limitaciones.** Índice de Precios de Consumo Armonizado (IPCA) que el INE elabora para Eurostat con el método común europeo. El último mes puede ser un dato adelantado y revisarse.

*Nota interna:* Eurostat prc_hicp_minr, CP0451. Comprobado el 02-12-2026 (2026-10 = 11,1). Relacionado con PP-FIS-0015 y VOX-FIS-0006.

## 28. Precio de los carburantes: variación anual

- **Identificador:** `eurostat-ipca-carburantes`
- **Organismo:** Eurostat · **Serie:** `prc_hicp_minr?coicop18=CP0722&geo=ES&unit=RCH_A`
- **Periodicidad:** mensual · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/prc_hicp_esms.htm

**Qué mide.** Cuánto ha cambiado, en porcentaje, el precio de la gasolina, el gasóleo y otros carburantes para vehículos respecto al mismo mes del año anterior.

**Cómo se elabora y limitaciones.** Índice de Precios de Consumo Armonizado (IPCA) que el INE elabora para Eurostat con el método común europeo. El último mes puede ser un dato adelantado y revisarse.

*Nota interna:* Eurostat prc_hicp_minr, CP0722. Comprobado el 02-12-2026 (2026-10 = 28,7).

## 29. Inflación subyacente (sin energía ni alimentos)

- **Identificador:** `eurostat-ipca-subyacente`
- **Organismo:** Eurostat · **Serie:** `prc_hicp_minr?coicop18=TOT_X_NRG_FOOD&geo=ES&unit=RCH_A`
- **Periodicidad:** mensual · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/prc_hicp_esms.htm

**Qué mide.** Variación anual de los precios sin contar la energía, los alimentos, el alcohol y el tabaco, que son los más volátiles. Muestra la tendencia de fondo de la inflación.

**Cómo se elabora y limitaciones.** Índice de Precios de Consumo Armonizado (IPCA) que el INE elabora para Eurostat con el método común europeo. El último mes puede ser un dato adelantado y revisarse.

*Nota interna:* Eurostat prc_hicp_minr, TOT_X_NRG_FOOD. Comprobado el 02-12-2026 (2026-11 = 3,0).

## 30. Salarios por hora trabajada: variación anual

- **Identificador:** `eurostat-coste-salarial-variacion-anual`
- **Organismo:** Eurostat · **Serie:** `lc_lci_r2_q?geo=ES&lcstruct=D11&nace_r2=B-S&s_adj=NSA&unit=PCH_SM`
- **Periodicidad:** trimestral · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2015-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/lc_lci_r2_q/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/lci_esms.htm

**Qué mide.** Cuánto han subido, en porcentaje, los sueldos por hora trabajada en España (industria, construcción y servicios) respecto al mismo trimestre del año anterior. No descuenta la inflación: para saber si se gana poder adquisitivo hay que compararlo con la inflación.

**Cómo se elabora y limitaciones.** Índice de Coste Laboral (componente de sueldos y salarios) que elabora el INE con el método común europeo. Mide el coste por hora efectivamente trabajada; puede variar por cambios en las horas trabajadas o en el calendario. Los últimos trimestres pueden revisarse.

*Nota interna:* Eurostat lc_lci_r2_q, D11, B-S, PCH_SM, NSA. Comprobado el 02-12-2026 (2026-Q2 = 4,7).

## 31. Afiliados a la Seguridad Social (media mensual)

- **Identificador:** `segsocial-afiliados-medios`
- **Organismo:** Seguridad Social · **Serie:** `segsocial:afiliados-medios:total`
- **Periodicidad:** mensual · **Unidad:** personas · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://datos.gob.es/es/catalogo/e05072501-afiliados-medios-de-la-seguridad-social-por-sexo-pais-y-regimen
- **Metodología oficial:** https://www.seg-social.es/wps/portal/wss/internet/EstadisticasPresupuestosEstudios/Estadisticas/EST8

**Qué mide.** Número medio de personas afiliadas y en alta en la Seguridad Social cada mes (asalariados, autónomos y demás regímenes). Es el dato de empleo más rápido: se publica a primeros del mes siguiente.

**Cómo se elabora y limitaciones.** Datos abiertos de la Seguridad Social (afiliados medios por régimen, sexo y nacionalidad). Se toma la fila «TOTAL» de todas las nacionalidades y regímenes. Una persona con dos empleos puede contar dos veces. La media se redondea a la unidad; el valor original con decimales se conserva. No está desestacionalizado: en verano y en Navidad suele subir.

*Nota interna:* Consulta guardada PX-Web af1913af-e475-4307-84c4-fbd228d2fc07 (CSV Windows-1252). Comprobado el 02-12-2026: oct-2026 = 22.624.165.

## 32. Afiliados extranjeros a la Seguridad Social (media mensual)

- **Identificador:** `segsocial-afiliados-extranjeros`
- **Organismo:** Seguridad Social · **Serie:** `segsocial:afiliados-medios:extranjeros`
- **Periodicidad:** mensual · **Unidad:** personas · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://datos.gob.es/es/catalogo/e05072501-afiliados-medios-de-la-seguridad-social-por-sexo-pais-y-regimen
- **Metodología oficial:** https://www.seg-social.es/wps/portal/wss/internet/EstadisticasPresupuestosEstudios/Estadisticas/EST8

**Qué mide.** Número medio de personas de nacionalidad extranjera afiliadas y en alta en la Seguridad Social cada mes. Muestra cuántos inmigrantes trabajan de forma regular.

**Cómo se elabora y limitaciones.** Datos abiertos de la Seguridad Social. Se calcula restando al total los afiliados de nacionalidad española (resta exacta de dos cifras oficiales; incluye la fila «no consta»). Mide nacionalidad, no país de nacimiento: quien obtiene la nacionalidad española deja de contar aquí. La media se redondea a la unidad.

*Nota interna:* Mismo fichero que segsocial-afiliados-medios: TOTAL menos «724. España».

## 33. Paro registrado en las oficinas de empleo

- **Identificador:** `sepe-paro-registrado`
- **Organismo:** SEPE · **Serie:** `sepe:paro-registrado:suma-municipios`
- **Periodicidad:** mensual · **Unidad:** personas · **Cobertura:** España
- **Histórico que se cargará:** desde 2019-01
- **Fuente oficial:** https://datos.gob.es/es/catalogo/ea0041513-paro-registrado-por-municipio
- **Metodología oficial:** https://datos.gob.es/es/catalogo/ea0041513-paro-registrado-por-municipio

**Qué mide.** Número de personas inscritas como demandantes de empleo en paro en los servicios públicos de empleo el último día de cada mes.

**Cómo se elabora y limitaciones.** Datos abiertos del SEPE «Paro registrado por municipio». El total de España es la suma de todos los municipios. En los municipios con menos de 5 parados el SEPE no da la cifra exacta por secreto estadístico y no se suman, por lo que el total puede quedar unos miles de personas por debajo del que publica el Ministerio de Trabajo en sus notas de prensa (la ficha de cada dato indica cuántos municipios faltan). No es la tasa de paro de la EPA: mide inscripciones en las oficinas, no una encuesta. Los fijos discontinuos sin actividad no cuentan como parados.

*Nota interna:* Ficheros anuales Paro_por_municipios_AAAA_csv.csv en sede.sepe.gob.es (robots.txt permite la ruta). Comprobado el 02-12-2026: oct-2026 = 2.419.035 (1.587 municipios con «<5»). Relacionado con PP-EMP-0012. El fichero de 2020 no incluye diciembre de 2020: ese mes queda sin dato (no se estima).

## 34. Producción industrial: variación anual

- **Identificador:** `ine-produccion-industrial-variacion-anual`
- **Organismo:** INE · **Serie:** `IPI14424`
- **Periodicidad:** mensual · **Unidad:** % (tasa de variación anual) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://www.ine.es/consul/serie.do?s=IPI14424
- **Metodología oficial:** https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736145519&idp=1254735576715

**Qué mide.** Cuánto ha aumentado o disminuido, en porcentaje, lo que produce la industria española (fábricas, minas, energía y agua) respecto al mismo mes del año anterior. Un valor negativo significa que se produce menos que hace un año.

**Cómo se elabora y limitaciones.** Índice de Producción Industrial que el INE elabora cada mes con una encuesta a establecimientos industriales. Se usa la serie corregida de efectos de calendario (tiene en cuenta que un mes puede tener más o menos días laborables que el mismo mes del año anterior). Mide volumen de producción, no empleo ni facturación. El último mes es provisional y puede revisarse.

*Nota interna:* INE IPI, tabla 60276, Total Nacional, Total industria, variación anual, datos ajustados de calendario. Comprobado el 02-12-2026: sep-2026 = 2,1 (provisional). Relacionado con VOX-IND-0003 (plan de reindustrialización).

## 35. Compraventa de viviendas (número al mes)

- **Identificador:** `ine-compraventa-viviendas`
- **Organismo:** INE · **Serie:** `ETDP1510`
- **Periodicidad:** mensual · **Unidad:** viviendas · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://www.ine.es/consul/serie.do?s=ETDP1510
- **Metodología oficial:** https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736171438&menu=ultiDatos&idp=1254735576606

**Qué mide.** Número de viviendas que se han vendido en España en el mes, nuevas y usadas, según las inscripciones en los registros de la propiedad.

**Cómo se elabora y limitaciones.** Estadística de Transmisiones de Derechos de la Propiedad del INE, elaborada con la información de los registros de la propiedad. Cuenta las compraventas cuando se inscriben en el registro, lo que ocurre algún tiempo después de la firma ante notario. Varía mucho según la época del año (agosto suele ser bajo), por lo que conviene comparar cada mes con el mismo mes del año anterior. El último mes es provisional.

*Nota interna:* INE ETDP, tabla 6149, Total Nacional, Compraventa, Total viviendas, Número. Comprobado el 02-12-2026: sep-2026 = 54.548 (provisional). Relacionado con PP-VIV-0010 (aval para la compra) y PP-VIV-0014 (ITP).

## 36. Hipotecas sobre viviendas (número al mes)

- **Identificador:** `ine-hipotecas-viviendas`
- **Organismo:** INE · **Serie:** `HPT34618`
- **Periodicidad:** mensual · **Unidad:** hipotecas · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://www.ine.es/consul/serie.do?s=HPT34618
- **Metodología oficial:** https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736170236&menu=ultiDatos&idp=1254735576606

**Qué mide.** Número de hipotecas firmadas sobre viviendas en España en el mes, según las inscripciones en los registros de la propiedad. Indica cuántas familias financian la compra (u otra operación) con un préstamo garantizado por su vivienda.

**Cómo se elabora y limitaciones.** Estadística de Hipotecas del INE, elaborada con la información de los registros de la propiedad. Cuenta las hipotecas cuando se inscriben en el registro, algún tiempo después de la firma. Incluye todas las hipotecas constituidas sobre viviendas, no solo las de compra. Varía mucho según la época del año, por lo que conviene comparar cada mes con el mismo mes del año anterior. El último mes es provisional.

*Nota interna:* INE HPT, tabla 3200, Viviendas, Número de hipotecas, Total Nacional, «Base nueva», mensual. Comprobado el 02-12-2026: sep-2026 = 46.469 (provisional). Relacionado con PP-VIV-0010 (aval para la compra).

## 37. Trámites con la Administración por internet

- **Identificador:** `eurostat-administracion-electronica`
- **Organismo:** Eurostat · **Serie:** `isoc_ciegi_ac?geo=ES&ind_type=IND_TOTAL&indic_is=I_IUGOV1&unit=PC_IND`
- **Periodicidad:** anual · **Unidad:** % de la población · **Cobertura:** España
- **Histórico que se cargará:** desde 2022-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/isoc_ciegi_ac/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/isoc_i_esms.htm

**Qué mide.** Porcentaje de personas que en los últimos 12 meses se han relacionado con alguna administración pública por internet (web o aplicación): pedir cita, consultar datos personales, presentar formularios, pedir certificados, etc.

**Cómo se elabora y limitaciones.** Encuesta europea sobre uso de las tecnologías de la información en los hogares, que en España realiza el INE. Mide si la gente usa la administración electrónica, no si los trámites funcionan bien. En 2022 Eurostat cambió la definición de este indicador; la serie empieza ese año para no mezclar las dos definiciones.

*Nota interna:* Eurostat isoc_ciegi_ac, I_IUGOV1 («as of 2022»), PC_IND, IND_TOTAL. La serie anterior I_IUGOV12 termina en 2021 y no se enlaza (distinta definición). Comprobado el 02-12-2026: 2025 = 62,63. Relacionado con PP-ADM-0003 (cargas administrativas).

## 38. Empresas que usan inteligencia artificial

- **Identificador:** `eurostat-empresas-ia`
- **Organismo:** Eurostat · **Serie:** `isoc_eb_ai?geo=ES&indic_is=E_AI_TANY&nace_r2=C10-S951_X_K&size_emp=GE10&unit=PC_ENT`
- **Periodicidad:** anual · **Unidad:** % de las empresas · **Cobertura:** España
- **Histórico que se cargará:** desde 2021-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/isoc_eb_ai/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/isoc_e_esms.htm

**Qué mide.** Porcentaje de empresas de 10 o más trabajadores que usan al menos una tecnología de inteligencia artificial (análisis de textos, reconocimiento de voz o de imágenes, generación de textos o imágenes, aprendizaje automático, automatización, etc.).

**Cómo se elabora y limitaciones.** Encuesta europea sobre uso de las tecnologías de la información en las empresas, que en España realiza el INE. Incluye la industria y los servicios, sin el sector financiero ni la agricultura. No hay dato de 2022 porque la pregunta no se hizo ese año.

*Nota interna:* Eurostat isoc_eb_ai, E_AI_TANY, PC_ENT, GE10, C10-S951_X_K. Comprobado el 02-12-2026: 2021 = 7,67; 2023 = 9,18; 2024 = 11,31; 2025 = 20,27 (sin dato en 2022).

## 39. Especialistas en tecnologías de la información (% del empleo)

- **Identificador:** `eurostat-especialistas-tic`
- **Organismo:** Eurostat · **Serie:** `isoc_sks_itspt?geo=ES&unit=PC_EMP`
- **Periodicidad:** anual · **Unidad:** % del empleo · **Cobertura:** España
- **Histórico que se cargará:** desde 2021-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/isoc_sks_itspt/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/isoc_skslf_esms.htm

**Qué mide.** Porcentaje de las personas ocupadas que trabajan como especialistas en tecnologías de la información y las comunicaciones (programadores, técnicos de sistemas y redes, analistas, etc.).

**Cómo se elabora y limitaciones.** Calculado por Eurostat a partir de la Encuesta de Población Activa (EPA) del INE. En 2021 hay un corte de serie, por lo que la serie empieza ese año. Eurostat señala que la definición aplicada a España difiere en algún aspecto de la común (marca «d»), lo que debe tenerse en cuenta al comparar con otros países.

*Nota interna:* Eurostat isoc_sks_itspt, PC_EMP. Marcas: 2021 «bd», 2022-2025 «d»; antes de 2021, «e» (estimado). Comprobado el 02-12-2026: 2025 = 4,8.

## 40. Pacientes en lista de espera para una operación

- **Identificador:** `sanidad-lista-espera-quirurgica`
- **Organismo:** Ministerio de Sanidad · **Serie:** `sanidad:sisle:leq-pacientes`
- **Periodicidad:** semestral · **Unidad:** pacientes · **Cobertura:** España
- **Histórico que se cargará:** desde 2021-01
- **Fuente oficial:** https://www.sanidad.gob.es/estadEstudios/estadisticas/inforRecopilaciones/listaEspera.htm
- **Metodología oficial:** https://www.boe.es/buscar/act.php?id=BOE-A-2003-11266

**Qué mide.** Número de pacientes de la sanidad pública que esperan una operación no urgente programada, en toda España, el último día de junio o de diciembre. Solo cuenta la «espera estructural»: la atribuible a la organización y los recursos, no la de quien la aplaza por decisión propia.

**Cómo se elabora y limitaciones.** Informes semestrales del Sistema de Información sobre Listas de Espera del SNS (SISLE-SNS), Ministerio de Sanidad, con los criterios del Real Decreto 605/2003. Las cifras las aporta cada comunidad autónoma, que gestiona sus hospitales; el Ministerio las agrega y publica, y cada administración responde de sus datos. El Ministerio solo las publica en PDF: AuditaGobierno toma la fila «TOTAL» de la tabla por especialidades (página 3 de cada informe) con un programa, la comprueba con una segunda lectura independiente y con las diferencias que publica el propio informe, y guarda el enlace y la huella digital de cada PDF. Situación a 30 de junio y a 31 de diciembre; cada informe se publica varios meses después. El informe de diciembre de 2025 es la versión rectificada por el Ministerio el 24-09-2026 (datos de Castilla-La Mancha).

*Nota interna:* Fila TOTAL, columna «Total pacientes en espera estructural». Comprobado el 02-12-2026: dic-2025 = 853.740. Relacionado con PP-SAN-0004, VOX-SAN-0001 y VOX-SAN-0007.

## 41. Tiempo medio de espera para una operación

- **Identificador:** `sanidad-tiempo-espera-quirurgica`
- **Organismo:** Ministerio de Sanidad · **Serie:** `sanidad:sisle:leq-tiempo-medio`
- **Periodicidad:** semestral · **Unidad:** días · **Cobertura:** España
- **Histórico que se cargará:** desde 2021-01
- **Fuente oficial:** https://www.sanidad.gob.es/estadEstudios/estadisticas/inforRecopilaciones/listaEspera.htm
- **Metodología oficial:** https://www.boe.es/buscar/act.php?id=BOE-A-2003-11266

**Qué mide.** Días que, de media, llevan esperando los pacientes que están en la lista de espera quirúrgica el día del corte (30 de junio o 31 de diciembre). Para el conjunto de España es la media ponderada de las comunidades autónomas.

**Cómo se elabora y limitaciones.** Informes semestrales del Sistema de Información sobre Listas de Espera del SNS (SISLE-SNS), Ministerio de Sanidad, con los criterios del Real Decreto 605/2003. Las cifras las aporta cada comunidad autónoma, que gestiona sus hospitales; el Ministerio las agrega y publica, y cada administración responde de sus datos. El Ministerio solo las publica en PDF: AuditaGobierno toma la fila «TOTAL» de la tabla por especialidades (página 3 de cada informe) con un programa, la comprueba con una segunda lectura independiente y con las diferencias que publica el propio informe, y guarda el enlace y la huella digital de cada PDF. Situación a 30 de junio y a 31 de diciembre; cada informe se publica varios meses después. El informe de diciembre de 2025 es la versión rectificada por el Ministerio el 24-09-2026 (datos de Castilla-La Mancha).

*Nota interna:* Fila TOTAL, columna «Tiempo medio de espera (días)». Comprobado el 02-12-2026: dic-2025 = 122; jun-2025 se publicó con un decimal (118,6). Relacionado con PP-SAN-0004 y VOX-SAN-0001.

## 42. Pacientes que llevan más de 6 meses esperando una operación

- **Identificador:** `sanidad-espera-mas-6-meses`
- **Organismo:** Ministerio de Sanidad · **Serie:** `sanidad:sisle:leq-mas-6-meses`
- **Periodicidad:** semestral · **Unidad:** % de los pacientes en espera · **Cobertura:** España
- **Histórico que se cargará:** desde 2021-01
- **Fuente oficial:** https://www.sanidad.gob.es/estadEstudios/estadisticas/inforRecopilaciones/listaEspera.htm
- **Metodología oficial:** https://www.boe.es/buscar/act.php?id=BOE-A-2003-11266

**Qué mide.** De todos los pacientes que esperan una operación en la sanidad pública, porcentaje de los que llevan más de seis meses esperando el día del corte.

**Cómo se elabora y limitaciones.** Informes semestrales del Sistema de Información sobre Listas de Espera del SNS (SISLE-SNS), Ministerio de Sanidad, con los criterios del Real Decreto 605/2003. Las cifras las aporta cada comunidad autónoma, que gestiona sus hospitales; el Ministerio las agrega y publica, y cada administración responde de sus datos. El Ministerio solo las publica en PDF: AuditaGobierno toma la fila «TOTAL» de la tabla por especialidades (página 3 de cada informe) con un programa, la comprueba con una segunda lectura independiente y con las diferencias que publica el propio informe, y guarda el enlace y la huella digital de cada PDF. Situación a 30 de junio y a 31 de diciembre; cada informe se publica varios meses después. El informe de diciembre de 2025 es la versión rectificada por el Ministerio el 24-09-2026 (datos de Castilla-La Mancha).

*Nota interna:* Fila TOTAL, columna «Porcentaje más de 6 meses». Comprobado el 02-12-2026: dic-2025 = 21,6. Relacionado con PP-SAN-0004 y VOX-SAN-0001.

## 43. Trabajadores autónomos afiliados a la Seguridad Social (media mensual)

- **Identificador:** `segsocial-autonomos`
- **Organismo:** Seguridad Social · **Serie:** `segsocial:afiliados-medios:autonomos`
- **Periodicidad:** mensual · **Unidad:** personas · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://datos.gob.es/es/catalogo/e05072501-afiliados-medios-de-la-seguridad-social-por-sexo-pais-y-regimen
- **Metodología oficial:** https://www.seg-social.es/wps/portal/wss/internet/EstadisticasPresupuestosEstudios/Estadisticas/EST8

**Qué mide.** Número medio de personas afiliadas cada mes al Régimen Especial de Trabajadores Autónomos (RETA), es decir, trabajadores por cuenta propia: autónomos, socios de algunas sociedades y familiares colaboradores.

**Cómo se elabora y limitaciones.** Datos abiertos de la Seguridad Social (afiliados medios por régimen, sexo y nacionalidad). Es la suma exacta de las dos columnas oficiales del RETA en la fila «TOTAL»: régimen general de autónomos y trabajadores agrarios por cuenta propia (SETA), que forman parte del RETA. No incluye a los trabajadores del mar por cuenta propia, que tienen su propio régimen. La media se redondea a la unidad; el valor original con decimales se conserva. No está desestacionalizado.

*Nota interna:* Mismo fichero que segsocial-afiliados-medios: fila TOTAL, columnas «RÉGIMEN ESPECIAL TRABAJADORES AUTÓNOMOS(NO SETA)» + «(SETA)». Comprobado el 02-12-2026: oct-2026 = 3.501.598 (3.344.364,95 + 157.232,57). Relacionado con PP-EMP-0007, VOX-EMP-0001 y PP-EMP-0001.

## 44. Jóvenes que ni estudian ni trabajan (15 a 29 años)

- **Identificador:** `eurostat-ninis`
- **Organismo:** Eurostat · **Serie:** `edat_lfse_20?age=Y15-29&geo=ES&sex=T&training=NO_FE_NO_NFE&unit=PC&wstatus=NEMP`
- **Periodicidad:** anual · **Unidad:** % de los jóvenes de 15 a 29 años · **Cobertura:** España
- **Histórico que se cargará:** desde 2021-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/edat_lfse_20/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/edat1_esms.htm

**Qué mide.** Porcentaje de jóvenes de 15 a 29 años que no tienen empleo y no están estudiando ni recibiendo ninguna formación.

**Cómo se elabora y limitaciones.** Encuesta de Población Activa (EPA) del INE, con el método común europeo. Incluye tanto a quienes buscan empleo como a quienes no lo buscan. En 2021 la EPA cambió de método (corte de serie): la serie empieza ese año para no mezclar métodos. Eurostat señala que la definición aplicada a España difiere en algún aspecto de la común (marca «d»).

*Nota interna:* Eurostat edat_lfse_20, T, Y15-29, NO_FE_NO_NFE, NEMP, PC. 2021 «bd», después «d». Comprobado el 02-12-2026: 2025 = 11,5.

## 45. Paro de larga duración (más de un año buscando empleo)

- **Identificador:** `eurostat-paro-larga-duracion`
- **Organismo:** Eurostat · **Serie:** `une_ltu_q?age=Y15-74&geo=ES&indic_em=LTU&s_adj=NSA&sex=T&unit=PC_ACT`
- **Periodicidad:** trimestral · **Unidad:** % de la población activa · **Cobertura:** España
- **Histórico que se cargará:** desde 2021-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/une_ltu_q/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/lfsi_esms.htm

**Qué mide.** Porcentaje de la población activa (personas que trabajan o buscan trabajo) que lleva doce meses o más en paro buscando empleo.

**Cómo se elabora y limitaciones.** Encuesta de Población Activa (EPA) del INE, con el método común europeo; datos sin desestacionalizar. En 2021 la EPA cambió de método: la serie empieza ese año. Eurostat marca la serie de España con «d» (definición diferente en algún aspecto).

*Nota interna:* Eurostat une_ltu_q, LTU, Y15-74, PC_ACT, NSA, T. Comprobado el 02-12-2026: 2026-Q2 = 3,2.

## 46. Personas que no reciben la atención médica que necesitan por las listas de espera

- **Identificador:** `eurostat-necesidades-medicas-lista-espera`
- **Organismo:** Eurostat · **Serie:** `hlth_silc_08?age=Y_GE16&geo=ES&quant_inc=TOTAL&reason=WLIST&sex=T&unit=PC`
- **Periodicidad:** anual · **Unidad:** % de la población de 16 años o más · **Cobertura:** España
- **Histórico que se cargará:** desde 2015-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/hlth_silc_08/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/hlth_silc_01_esms.htm

**Qué mide.** Porcentaje de personas de 16 años o más que dicen que en los últimos 12 meses necesitaron una consulta o un tratamiento médico y no lo recibieron porque la lista de espera era demasiado larga.

**Cómo se elabora y limitaciones.** Encuesta de Condiciones de Vida (ECV) del INE, con el método común europeo (EU-SILC). Es lo que declaran las personas encuestadas, no un registro de los servicios de salud; complementa las listas de espera oficiales del Ministerio de Sanidad. Por ser un porcentaje pequeño, puede variar por el margen de error de la encuesta.

*Nota interna:* Eurostat hlth_silc_08, WLIST, TOTAL, Y_GE16, T, PC. Comprobado el 02-12-2026: 2020 = 0,4; 2025 = 1,5. Relacionado con PP-SAN-0004 y VOX-SAN-0001.

## 47. Poder adquisitivo de los hogares (renta disponible real por habitante)

- **Identificador:** `eurostat-renta-real-hogares`
- **Organismo:** Eurostat · **Serie:** `nasq_10_ki?geo=ES&na_item=B6G_R_HAB_2010&s_adj=SCA&sector=S14_S15&unit=PC`
- **Periodicidad:** trimestral · **Unidad:** índice (2010 = 100) · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://ec.europa.eu/eurostat/databrowser/view/nasq_10_ki/default/table
- **Metodología oficial:** https://ec.europa.eu/eurostat/cache/metadata/en/nasq_10_nf_tr_esms.htm

**Qué mide.** Evolución de la renta de la que disponen los hogares por habitante, una vez pagados impuestos y cotizaciones y descontada la inflación. Si sube, los hogares pueden comprar más con lo que ingresan; 100 es el nivel de 2010.

**Cómo se elabora y limitaciones.** Cuentas nacionales por sectores (cuentas trimestrales del INE con el método común europeo), corregidas de estacionalidad y calendario. «Real» significa descontada la subida de los precios del consumo de los hogares. Los últimos trimestres son provisionales y se revisan.

*Nota interna:* Eurostat nasq_10_ki, B6G_R_HAB_2010, S14_S15, SCA. Comprobado el 02-12-2026: 2026-Q2 = 108,67 (provisional).

## 48. Salario medio por trabajador y mes

- **Identificador:** `ine-salario-medio-mensual`
- **Organismo:** INE · **Serie:** `ETCL1527`
- **Periodicidad:** trimestral · **Unidad:** euros al mes · **Cobertura:** España
- **Histórico que se cargará:** desde 2018-01
- **Fuente oficial:** https://www.ine.es/consul/serie.do?s=ETCL1527
- **Metodología oficial:** https://www.ine.es/dyngs/IOE/es/operacion.htm?numinv=30187

**Qué mide.** Coste salarial medio por trabajador y mes: lo que cobra de media cada trabajador en bruto (antes de impuestos y cotizaciones del trabajador), sumando sueldo ordinario y pagas extraordinarias, en la industria, la construcción y los servicios.

**Cómo se elabora y limitaciones.** Encuesta Trimestral de Coste Laboral del INE (empresas de la industria, la construcción y los servicios, sin el empleo del hogar ni la agricultura). Incluye jornada completa y parcial, por lo que la media baja si aumenta el trabajo a tiempo parcial. Varía mucho según el trimestre (las pagas extraordinarias de verano y Navidad se cobran en el 2.º y el 4.º): conviene comparar cada trimestre con el mismo del año anterior. No descuenta la inflación.

*Nota interna:* INE ETCL, tabla 6038, ambas jornadas, industria, construcción y servicios, coste salarial total, euros. Comprobado el 02-12-2026: 2026-T2 = 2.512,68 €; 2025-T2 = 2.416,50 €.

## Avisos que acompañarán siempre a estos datos

- La evolución de un indicador no demuestra por sí sola que el Gobierno sea responsable del resultado.
- Cuando dos organismos miden lo mismo (paro EPA/Eurostat, IPC/IPCA) se muestran ambas cifras; ninguna se presenta como "la correcta".
- Los datos provisionales o adelantados se marcan como tales y sus revisiones se conservan.
