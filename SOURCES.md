# SOURCES · Catálogo de fuentes y conectores

Leyenda de verificación: ✅ probado en vivo (30-11-2026) · 📄 documentado oficialmente, no probado aún · ❓ por investigar.

## 1. Fuentes estadísticas oficiales (indicadores)

| # | Organismo | Acceso | Formato | Estado | Notas |
|---|---|---|---|---|---|
| 1 | **INE** | API Tempus3 `https://servicios.ine.es/wstempus/js/ES/{FUNCION}/{id}` (`DATOS_SERIE`, `DATOS_TABLA`, `TABLAS_OPERACION`…), `nult` para últimos N datos, `tip=AM` formato amigable | JSON | ✅ conector | Sin clave. **Bloquea (403) los identificadores de cliente que contienen "Bot"**. Los códigos de serie cambian con los cambios de base (IPC: `IPC251856` base 2021 hasta dic-2025 → `IPC290750` ECOICOP v2 desde 2026). Ver `docs/10-conectores.md`. |
| 2 | **Eurostat** | API de difusión `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{dataset}?geo=ES&…` | JSON-stat 2.0 | ✅ conector | Sin clave. En uso: `une_rt_m`, `prc_hicp_minr` (sustituye a `prc_hicp_manr`, que termina en 2025), `gov_10q_ggdebt`. Candidatos: `gov_10dd_edpt1`, `namq_10_gdp`, `nama_10_pc`, `gov_10a_taxag`. Reutilización libre citando la fuente. |
| 3 | **BOE** | API datos abiertos: sumario diario `https://www.boe.es/datosabiertos/api/boe/sumario/AAAAMMDD`, legislación consolidada `/datosabiertos/api/legislacion-consolidada` | JSON/XML (cabecera `Accept`) | ✅ conector (sumario) | Días sin BOE → 404. Sin clave. Base para compromisos legislativos y fechas oficiales (toma de posesión, nombramientos). |
| 4 | **Banco de España** | Servicio web de estadísticas (API) — documentación: https://www.bde.es/webbe/es/estadisticas/recursos/api-estadisticas-bde.html | JSON (respuesta comprimida) | ✅ responde | Dos tipos de petición: último dato y serie completa. Códigos desde BIEST. Deuda pública (Protocolo de Déficit Excesivo), tipos, etc. |
| 5 | **Seguridad Social** | Afiliación: datos abiertos PX-Web (w6.seg-social.es). Pensiones: Excel mensual «REG<AAAAMM>.xlsx» en www.seg-social.es (…/Estadisticas/EST23/EST24 y el histórico …/EST23/2575) | CSV / XLSX | ✅ conectores | Sin API. Afiliación desde datos.gob.es; pensión media con lector de .xlsx propio e histórico desde ago-2020 (docs/10-conectores.md). robots.txt sin restricciones (02-12-2026). |
| 6 | **Ministerio de Hacienda** | Recaudación (AEAT informes mensuales), Presupuestos | XLSX/PDF | ❓ | Probablemente descarga de ficheros. |
| 7 | **IGAE** | Ejecución presupuestaria, déficit en contabilidad nacional | XLSX | ❓ | Probablemente descarga de ficheros. |
| 8 | **Congreso de los Diputados** | Portal de datos abiertos (XML/JSON/CSV según la propia web), diarios de sesiones | JSON/XML/CSV/PDF | ⚠️ 403 a clientes automáticos | Su cortafuegos bloquea peticiones automáticas. Opciones: descargas directas de ficheros, contacto con el Congreso para acceso, o carga semiautomática. **No se intentará eludir el bloqueo.** |
| 9 | **Ministerio de Vivienda (MIVAU)** | Boletín estadístico (servidor `boletinestadistico.transportes.gob.es`, ficheros en `cdn.transportes.gob.es/estadistica/BoletinOnline2/`). Vivienda libre: iniciadas `32100500.xls`, **terminadas `32101000.xls`** (mensuales; anuales `32200500`/`32201000`). Vivienda protegida: **calificaciones definitivas, planes estatales y autonómicos `31205000.xls`** (mensual; anual `31306000`). Metodologías: `mivau.gob.es/recursos_mfom/comodin/recursos/2025-02_metodologia_vivienda_libre.pdf` y `…_vivienda_protegida.pdf` | XLS (Excel antiguo) | ✅ conector `mivau` (01-12-2026), fichas pendientes de aprobación; cifras de 2024 comprobadas en las notas oficiales del Ministerio (La Moncloa, 23-05-2025 y 04-07-2025) | `www.mivau.gob.es` responde 404 a clientes automáticos identificados (no se elude); el boletín y el CDN sí responden y su `robots.txt` no prohíbe nada. Última actualización vista: 09-10-2026. Para PP-VIV-0001 (M-015): terminadas = libres terminadas + protegidas con calificación definitiva (suma que publica el propio Ministerio); iniciadas como contexto. Pendiente: permiso para descargar y aprobación de la ficha. |
| 10 | **Ministerio de Trabajo** | Paro registrado (SEPE), estadísticas laborales | XLSX/CSV | ❓ | Paro registrado también vía datos.gob.es. |
| 11 | **datos.gob.es** | API del catálogo `https://datos.gob.es/apidata/…` | JSON | ✅ | Útil para localizar conjuntos de datos de otros organismos. |
| 12 | **Ministerio de Sanidad** | Listas de espera (SISLE) | PDF/XLSX semestral | ❓ | |
| 13 | **Ministerio del Interior** | Resultados electorales (infoelectoral), Balance de criminalidad | — | ⚠️ 403 a clientes automáticos | Para la legislatura: usar BOE (proclamación de electos de la Junta Electoral Central). El Portal Estadístico de Criminalidad (estadisticasdecriminalidad.ses.mir.es) también redirige a una página de error 403 a los clientes automáticos (comprobado el 02-12-2026): no se elude; la criminalidad solo podría cargarse por vía semiautomática (descarga manual del propietario), como las llegadas irregulares. |
| 14 | **Senado** | Datos abiertos | — | ⚠️ 500 en la prueba | Reintentar en Fase 9. |
| 15 | **CIS** (Centro de Investigaciones Sociológicas) | Notas de prensa y avances de cada barómetro en `https://www.cis.es/es/w/…`; ficheros de cada estudio (XLSX/PDF) | HTML / XLSX / PDF | 📄 manual (portada) | Sin API conocida. Uso: «Lo que más preocupa» de la portada (M-017): lista completa de las preguntas 6R y 7R del barómetro y su desglose por edad, extraídos de los PDF oficiales («Frecuencias de preguntas» y «cruzadas por variables sociodemográficas») y aprobados por una persona. La macroencuesta preelectoral (3584) no pregunta por problemas. `robots.txt` no bloquea las notas; reutilización libre citando «Fuente: Centro de Investigaciones Sociológicas» y la fecha (Ley 37/2007). |

## 2. Fuentes de compromisos (partidos y declaraciones)

| Fuente | Partido | Método | Estado | Notas |
|---|---|---|---|---|
| pp.es | PP | Sitemap WordPress (`/wp-sitemap.xml`) | ✅ robots.txt permite el acceso | No hay RSS en `/feed`. Detectar entradas nuevas comparando el sitemap. |
| voxespana.es | Vox | API pública WordPress (`/wp-json/wp/v2/posts`) | ✅ API responde · portada 403 | robots.txt permite acceso general salvo zonas privadas. Frecuencia baja y agente identificado. |
| Programas electorales 2026 | PP, Vox | Descarga del PDF oficial (una vez) | ❓ | Fuente principal del arranque. Localizar URL oficial y guardar hash. |
| La Moncloa | Gobierno | RSS oficial | ✅ | Para medidas del Gobierno (origen E) cuando exista. |
| Canales oficiales de YouTube | PP, Vox | YouTube Data API v3 (clave gratuita, cuota diaria) | 📄 | La API da metadatos (título, fecha, descripción). **La descarga de subtítulos de vídeos ajenos no está permitida por la API oficial** (a reconfirmar en Fase 13). No se descargará audio/vídeo. Transcripción: revisión humana o fuentes alternativas (diario de sesiones, notas de prensa oficiales). |
| Diario de Sesiones del Congreso/Senado | Todos | Ficheros oficiales | ⚠️ ver bloqueo | Fuente textual de altísimo valor para intervenciones parlamentarias. |
| Medios de comunicación | — | Solo para **localizar** declaraciones | — | Nunca fuente primaria de indicadores. Se busca la fuente original. |

## 3. Condiciones de reutilización (resumen a confirmar en Fase 18 con lectura completa de cada aviso legal)

| Fuente | Condición general |
|---|---|
| INE | Reutilización permitida citando la fuente. |
| Eurostat | Reutilización permitida citando la fuente (política de la Comisión Europea). |
| BOE | Documentos oficiales; reutilización con cita de la fuente. |
| Banco de España | Reutilización citando la fuente. |
| Webs de partidos | Contenido protegido: **enlace + cita breve**, no reproducción íntegra. |
| YouTube | Enlace o inserción oficial; no descarga. |

## 3 bis. Noticias de la portada (23-12-2026)
Solo para la página «Noticias»; nunca para evaluar promesas ni para estadísticas. Titular propio, enlace y nombre del medio; no se copia el texto.

| Canal | Tipo | Uso |
|---|---|---|
| La Moncloa (RSS) | Oficial | Búsqueda diaria |
| Europa Press, Nacional (RSS) | Prensa | Búsqueda diaria |
| BOE, nombramientos y ceses | Oficial | Se aprovechan las alertas ya detectadas |

Direcciones exactas y reglas: `packages/connectors/src/news.ts`. Descartados: Congreso y EFE (rechazan programas), RTVE (canal sin actualizar), Senado (limita horarios).

## 4. Catálogo vigilado (implementado 01-12-2026)
El catálogo de fuentes que consultan las tareas automáticas está en `packages/indicators/src/sources.ts`, se sincroniza con la tabla `sources` y se publica en la web (`/fuentes`) con su última comprobación y resultado: API del INE, API de Eurostat, sumario del BOE, legislación consolidada del BOE y los programas electorales 2026 de PP (pp.es) y VOX (votasentidocomun.es). En uso también: API de legislación consolidada del BOE para comprobar derogaciones (Ley 12/2023, LO 1/2024).
