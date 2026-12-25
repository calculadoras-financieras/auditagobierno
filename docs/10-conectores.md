# 10 · Conectores de datos oficiales (Fase 9)

Código: `packages/connectors/`. Funcionan igual en Node (GitHub Actions) y en Cloudflare Workers.

## 1. Qué hace cada conector

| Conector | Fuente | Qué devuelve | Comportamiento especial |
|---|---|---|---|
| `ine` | API Tempus3 JSON del INE (`DATOS_SERIE/{código}?tip=AM`) | Observaciones normalizadas de una serie | Tipo de dato del INE → estado (`Definitivo`, `Provisional`, `Avance`); datos secretos sin valor numérico |
| `eurostat` | API de difusión de Eurostat (JSON-stat 2.0) | Observaciones de UNA serie (si la consulta devuelve varias, error) | Los periodos sin dato publicado se omiten; marcas `p`→provisional, `e`/`s`→estimado, `c`→confidencial; todas se conservan en `sourceFlags` |
| `boe` | API de datos abiertos del BOE (sumario diario) | Lista de disposiciones: identificador, título, sección, departamento, epígrafe, enlaces PDF/HTML/XML | Días sin BOE (domingos) → `null`, no error |

Común a todos (`src/http.ts`):
- Identificación: `RevisandoPromesas/0.1 (+https://github.com/calculadoras-financieras/auditagobierno)`. **No contiene la palabra "Bot"**: el cortafuegos del INE la bloquea con 403 (comprobado el 30-11-2026).
- Tiempo máximo de 30 s; 2 reintentos con espera creciente (2 s, 8 s) solo ante errores de red, 429 o 5xx. Un 403/4xx no se reintenta (respeto de bloqueos).
- Huella SHA-256 de cada respuesta.
- Validación del formato con Zod: si un organismo cambia su formato, el conector falla con un mensaje claro y **no devuelve datos dudosos**.
- Un periodo con formato desconocido es un error: nunca se adivina.

## 2. Series verificadas (catálogo `src/catalog.ts`, comprobadas el 30-11-2026)

| Id | Organismo | Código / consulta | Periodicidad |
|---|---|---|---|
| `ine-ipc-variacion-anual` | INE | `IPC290750` (tabla 76125, ECOICOP ver.2, base 2025) | Mensual |
| `ine-epa-tasa-paro` | INE | `EPA452434` (tabla 65334) | Trimestral |
| `ine-pib-variacion-anual` | INE | `CNTR6654` (tabla 67822, ajustado de estacionalidad y calendario) | Trimestral |
| `eurostat-tasa-paro-mensual` | Eurostat | `une_rt_m` geo=ES, s_adj=SA, age=TOTAL, sex=T, unit=PC_ACT | Mensual |
| `eurostat-ipca-variacion-anual` | Eurostat | `prc_hicp_minr` geo=ES, coicop18=TOTAL, unit=RCH_A | Mensual |
| `eurostat-deuda-publica-pib` | Eurostat | `gov_10q_ggdebt` geo=ES, sector=S13, na_item=GD, unit=PC_GDP | Trimestral |

## 2 bis. Ministerio de Vivienda (conector `mivau`, 01-12-2026)
- **Fuente**: boletín estadístico del Ministerio de Vivienda y Agenda Urbana; ficheros `.xls` en
  `https://cdn.transportes.gob.es/estadistica/BoletinOnline2/<código>.xls`. `www.mivau.gob.es` responde 404 a los clientes
  automáticos identificados (no se elude); el boletín y su CDN sí responden y el `robots.txt` del boletín no prohíbe nada.
- **Lector propio de .xls** (`src/xls.ts`, sin dependencias): contenedor CFB + registros BIFF8 (textos compartidos con
  continuaciones, NUMBER, RK, MULRK, fórmulas). Comprobado **celda a celda** contra xlrd 2.0.1 con los tres ficheros reales:
  42.908 celdas, 0 diferencias. La prueba automática fabrica un .xls mínimo (no se usan ficheros de terceros).
- **Extracción** (`src/mivau.ts`): fila «TOTAL NACIONAL», un valor por mes desde 2008. Se comprueba el título de la tabla
  (si el Ministerio la cambia, falla en vez de leer otra cosa) y que los meses sean consecutivos. Los meses aparecen escritos
  de varias formas («Ago.», «Agos.», «Abr»): se usan las tres primeras letras.
- **Series**: `mivau-viviendas-terminadas` = libres terminadas (32101000, ESTIMADAS) + protegidas con calificación definitiva
  (31205000), la misma suma que publica el Ministerio (**2024: 100.980**, coincide); valor original con los dos sumandos y
  estado «estimado». `mivau-viviendas-libres-iniciadas` = 32100500 (estimadas), como contexto.
- Último dato a 01-12-2026: junio de 2026 (unos 4 meses de retraso). Actualización de los ficheros: 09-10-2026.

## 3. Rupturas de serie detectadas

| Serie | Antes | Después | Consecuencia |
|---|---|---|---|
| IPC (INE) | `IPC251856`, base 2021, hasta dic-2025 | `IPC290750`, ECOICOP ver.2 base 2025, desde 2026 | Las comparaciones antes/después de 2026 deben usar el enlace oficial del INE o advertir de la ruptura (Fase 10, `indicator_relations`). |
| IPCA (Eurostat) | `prc_hicp_manr`, 1997–2025 | `prc_hicp_minr`, ECOICOP ver.2 | Ídem. |

## 4. Diferencias metodológicas conocidas (se mostrarán en la web)
- **Paro INE (EPA) vs Eurostat**: la EPA es trimestral y sin desestacionalizar en la serie elegida; Eurostat publica una estimación mensual armonizada y desestacionalizada. Ambas se mostrarán; ninguna se elige como "correcta".
- **IPC (INE) vs IPCA (Eurostat)**: el IPCA está armonizado para comparar entre países de la UE; sus ponderaciones y cobertura difieren del IPC nacional.

## 5. Limitaciones actuales
- Las etiquetas de unidad de Eurostat llegan en inglés (la API ofrece EN/FR/DE). La ficha del indicador las traducirá.
- `valueOriginal` es el número tal como llega en el JSON convertido a texto (p. ej. `5.0` llega como `5`). La respuesta íntegra queda identificada por su huella SHA-256; guardar copia íntegra en R2 se valorará en la Fase 16.
- Los conectores **todavía no escriben en la base de datos**: eso se hará en la Fase 10, cuando cada indicador tenga su ficha aprobada.

## 6. Pruebas
- Automáticas (`npm test`): usan respuestas **reales** grabadas el 30-11-2026 en `test/fixtures/` (sin conexión a Internet).
- En vivo (`npm run smoke -w @ag/connectors`): consulta las APIs reales y muestra lo que se obtendría, sin escribir nada.

## Seguridad Social — afiliados medios (02-12-2026)
- Fuente: datos abiertos de la Seguridad Social (catálogo datos.gob.es), tabla «2m. Afiliados Total Sistema por sexo, pais y regimen» de PX-Web en `w6.seg-social.es`, pedida con su propio formulario (`pxweb.ts`; CSV en Windows-1252, separador «;»). Hasta el 22-12-2026 se usaba la consulta guardada `af1913af-…`, que dejó de existir (404). robots.txt: no hay.
- `segsocial.ts`: toma la fila «TOTAL»; los extranjeros son TOTAL menos «724. España» (resta exacta). Media redondeada a la unidad en `valueNumeric`; el original con decimales se conserva.

## Seguridad Social — pensión media (02-12-2026)
- Fuente: estadística mensual de pensiones contributivas en vigor (INSS) en `www.seg-social.es` (robots.txt sin restricciones para estas páginas). No hay API ni datos abiertos: cada mes se publica el Excel «REG<AAAAMM>.xlsx» (pensiones según régimen y clase) en la página del último mes (`…/Estadisticas/EST23/EST24`) y queda en el «Histórico de estadísticas de pensiones publicadas» (`…/EST23/2575`, un apartado por año › «Pensiones contributivas en vigor» › «Pensiones por sexo, regímenes y clase»). Con Excel desde agosto de 2020; antes, el portal no ofrece ese fichero.
- `xlsx.ts`: lector mínimo de Excel moderno (ZIP + XML, sin dependencias; descompresión con `DecompressionStream`), con pruebas sobre ficheros fabricados.
- `pensiones.ts`: la Seguridad Social ha usado tres disposiciones de la tabla (2020; 2021-2023, hoja «REG2»; desde 2024, hoja «Régimen_clase»), así que el mes (título), los grupos («Total pensiones»/«Total», «Jubilación»), las columnas («Número», «Importe», «P. media») y la fila «Total sistema» se localizan por su texto. Se guarda la cifra tal como está en el fichero; desde 2024 se comprueba que la media = importe ÷ número.
- Histórico: `npm run pensiones-extract -w @ag/connectors -- --write` (descarga autorizada por el propietario el 02-12-2026; una petición cada 1,5 s) recorre el histórico, guarda los Excel en `data/raw/seg-social-pensiones/` (fuera de Git) y escribe `data/series/segsocial-pensiones.json` con enlace y sha256 de cada mes. Primera extracción: 76 meses (ago-2020 a nov-2026), sin huecos; los saltos de cada enero coinciden con las revalorizaciones anuales.
- Actualización automática: el conector lee ese fichero y consulta la página del último mes; si hay un Excel más reciente, lo descarga, lo lee y lo añade (comprobado en vivo el 02-12-2026: nov-2026 ya estaba, no descarga nada).

## SEPE — paro registrado (02-12-2026)
- Fuente: datos abiertos «Paro registrado por municipio», un CSV por año (desde 2019) en `sede.sepe.gob.es`, cuya robots.txt permite esa ruta. La web `www.sepe.es` prohíbe a los asistentes de IA y sus .xls/.pdf a todos los agentes: no se usa.
- `sepe.ts`: suma de los municipios; los municipios con «<5» (secreto estadístico) no se suman y su número se guarda en `sourceFlags`. El total puede quedar unos miles por debajo del de las notas del Ministerio. El fichero de 2020 no trae diciembre de 2020 (hueco, no se estima).

## Llegadas irregulares — vía semiautomática (03-12-2026)
- `interior.gob.es` responde 403 a clientes automáticos y su robots.txt veta los robots de Anthropic; el Portal de Transparencia solo tiene un informe de 2025; el portal de ACNUR prohíbe su API en robots.txt. Vía semiautomática aprobada el 02-12-2026: el propietario descarga a mano los informes quincenales (guía docs/guias/06) en `data/raw/interior/` (fuera de Git) y un programa los lee. Lector hecho el 03-12-2026 con los 6 primeros informes (31-12 de 2021 a 2025 y 30-11-2026): `npm run interior-extract -w @ag/connectors -- --write` lee cada PDF con `pdftotext -layout`, localiza cada cifra por el título de su sección (los títulos son iguales en todos los informes), exige que las partes sumen el total en la columna del año del informe, guarda las notas con asterisco del Ministerio (`pdftotext -raw`) y cruza la columna del año anterior con el informe previo: una diferencia es una **revisión** (prevalece la más reciente; 2024: 63.970 → 64.019) salvo que esa columna no cuadre consigo misma, que se anota como **errata** y no se usa (informe de 2023, columna de 2022: Península y Baleares 12.995 por 12.955). Escribe `data/series/interior-llegadas.json` con la huella de cada PDF. Conector `interior` (solo lee ese fichero): serie de **últimos 12 meses** (acumulado del año + total del año anterior − acumulado del año anterior hasta el mismo día; solo informes de fin de mes) y serie **anual**. Fichas pendientes de aprobación del propietario.
- Balance de criminalidad (02-12-2026): `www.interior.gob.es` y el Portal Estadístico de Criminalidad (`estadisticasdecriminalidad.ses.mir.es`, que redirige a `/error/403.html`) bloquean a los clientes automáticos. No se elude. Sin conector; posible vía semiautomática como la de llegadas irregulares si el propietario lo decide.
- Webs de los partidos y del Congreso (02-12-2026, T-058): www.voxespana.es y www.congreso.es responden 403 a los clientes automáticos en todas las páginas (también robots.txt en el Congreso); www.pp.es lo permite. No se vigila ninguna para no tratar desigual a los partidos.
- Referencias del Consejo de Ministros (La Moncloa, 02-12-2026): `robots.txt` de www.lamoncloa.gob.es vacío (no prohíbe nada). Índice `/consejodeministros/referencias/Paginas/index.aspx` (enlaza la referencia más reciente) y páginas `…/Paginas/AAAA/AAAAMMDD-referencia-rueda-de-prensa-ministros.aspx`. Se lee solo el «SUMARIO» (h3 = ministerio, li = asunto). La página la maquetan a mano y trae erratas de formato: las etiquetas en línea (`span`, `a`…) no separan palabras; el rótulo «SUMARIO» puede venir partido o en un párrafo; un ministerio puede llevar `h2`; un asunto puede ir fuera de la lista. Lo que parece una norma y no se reconoce también deja alerta (25-12-2026). Programa diario `cm-daily` → tabla `cm_alerts` para revisión humana.
- Listas de espera sanitarias (Ministerio de Sanidad, SISLE-SNS): solo hay informes PDF semestrales (corte a 30 de junio y 31 de diciembre). Vía semiautomática (02-12-2026, con autorización del propietario para descargar): 1) los PDF se guardan en `data/raw/sanidad/` (fuera de Git); 2) `npm run sanidad-extract -w @ag/connectors -- --write` lee con `pdftotext -raw` la fila «TOTAL» de la tabla por especialidades (página 3), comprueba que las diferencias publicadas por cada informe cuadran con el informe del mismo corte del año anterior y escribe `data/series/sanidad-listas-espera.json` con enlace, página y sha256 de cada PDF; 3) el conector `sanidad` solo lee ese fichero (funciona en GitHub Actions). Primera extracción: 10 informes (jun-2021 a dic-2025, este en su versión rectificada), 8 cruzados con el año anterior y todos comprobados con una segunda lectura independiente (pypdf). Consultas externas: las cifras nacionales solo aparecen en gráficos; no se extraen. Cuando salga un informe nuevo: descargarlo (con autorización), volver a ejecutar el programa y cargar.

