# Registro de cambios

## 26-12-2026 — La web no dice quién aprueba (M-045)
- Quitados «pendiente de revisión», «aprobada por una persona», «publicada con autorización» y «localizada por» de fichas, textos, descargas e imágenes para compartir.
- Prueba nueva (`sin-firmas.test.ts`) para que no vuelvan.

## 25-12-2026 — Agentes con el prefijo «audit»
- Ahora se llaman `audit-rp-analista`, `audit-rp-verificador` y `audit-rp-director`, para distinguirlos de los de otros proyectos.

## 25-12-2026 — La vigilancia del Consejo de Ministros ya no se salta normas por el formato
- Se leen enteras las palabras que La Moncloa parte con etiquetas («R|EAL DECRETO-LEY»). También se lee el sumario si su rótulo viene partido, si un ministerio lleva un rótulo equivocado o si un asunto está fuera de la lista.
- Lo que parece una norma y no se reconoce deja una alerta para que la mire una persona.
- Corregir los espacios de un título no duplica las alertas ya guardadas.
- Añadida en pruebas la alerta que faltaba: Real Decreto-ley 48/2026 (RTVE).

## 25-12-2026 — Agentes (T-073, M-044)
- El parte: `npm run parte -w @ag/commitments -- --target staging` dice qué hay nuevo que mirar. Si no puede leer algo, nunca da OK.
- `npm run parecidas`: las promesas más parecidas a una norma o alerta, 10 como máximo.
- Agentes `rp-analista`, `rp-verificador` y `rp-director`, con bloqueo por programa. Tarea diaria a las 11:15.
- `evaluations-load --id` carga una sola propuesta. El panel y el parte comparten umbrales y consultas.

## 24-12-2026 — Plazos de las promesas (M-043)
- «Inmediato» y «al inicio de la legislatura» se miden como el primer año, igual para todos los partidos; explicado en la metodología y en cada ficha.
- Cuenta atrás en PP-ADM-0021 y PPVOX-ENE-0001. Los plazos que dio un solo partido se rotulan «Solo PP» o «Solo Vox», también en la imagen para compartir.
- 15 fichas que decían «No se fijó plazo» muestran el del programa, con corrección pública. Cita añadida en PP-ECO-0003.
- `apply-corrections` admite rótulos de plazo y citas nuevas; el verificador de citas une las palabras cortadas entre dos páginas.

## 24-12-2026 — Portada: tres promesas de cada partido (M-042)
- «Promesas con fecha o cifra» muestra tres del PP y tres de Vox, alternadas y elegidas con la misma regla fija; antes salían seis del PP y ninguna de Vox.
- La regla se explica en la página de metodología. 22 pruebas nuevas.

## 24-12-2026 — Portada de inicio de legislatura (M-041)
- El marcador de cumplidas e incumplidas pasa al final; arriba, promesas con fecha o cifra y lo que más preocupa.

## 24-12-2026 · Publicación automática de lo claro (M-040)
- Las noticias de fuente oficial sin valoraciones se publican solas; la prensa y las dudosas esperan (opcional).
- Migración 0026: usuario «Publicación automática». `news-daily --file … --publicar` para hechos comprobados por el asistente.
- Publicadas en pruebas 5 noticias y las estadísticas de llegadas irregulares.

## 24-12-2026 · Sin avisos en el PC ni por correo
- Desactivada la tarea de Windows que abría ventanas. El informe de Interior se pide cuando el propietario pregunta qué falta.

## 24-12-2026 · El tiempo cuenta (M-039)
- «Sin avances» pasa a mostrarse como «Pendiente» (icono de reloj).
- Día de Gobierno en marcador, temas, fichas e imágenes para compartir.
- Aviso en las metas que tardan en verse y apartado «El tiempo cuenta» en la metodología.

## 24-12-2026 — La web pasa a llamarse Revisando Promesas (hecho en local; sin publicar)
- **Nombre nuevo** en todas las páginas, imágenes para compartir, logotipos, iconos, textos legales, descargas y RSS (M-038, T-070).
- **Móvil:** el botón de modo claro/oscuro muestra solo el icono en pantallas estrechas, para caber junto al nombre.
- **Logotipo sobre fondo claro:** corregido un borde blanco casi invisible alrededor del icono.
- `check-site` y una prueba nueva avisan si reaparece el nombre anterior.
- **Guía 09**: comprar el dominio y reservar el nombre en redes.

## 24-12-2026 — Aviso mensual del informe de Interior en el PC del propietario (T-071)
- Ventana de aviso desde el día 3 de cada mes, recogida del PDF de Descargas, comprobación de sumas y botón «Publicar» (sube solo el fichero de cifras). Probado en una copia del proyecto con el informe real de noviembre, y con archivos dañados o de otra fecha.
- El lector encuentra `pdftotext` en la versión actual de Git para Windows. Las dos series de Interior se revisan a diario.

## 24-12-2026 — Web más gráfica, imágenes para compartir, noticias y auditoría de seguridad (publicado en pruebas, versión 545c4c5f)
- **Objetivo de la web** escrito en `CLAUDE.md` (sencilla, gráfica, sin leer, todo se comparte) y en `docs/01`.
- **Rediseño**: portada, promesas, partidos y temas (páginas nuevas), datos, comparador y fichas. La portada baja de 6.648 a unas 600 palabras; el detalle sigue en las fichas, plegado.
- **Compartir**: cada promesa, partido, tema, dato y noticia genera su imagen (cuadrada u horizontal) con un botón.
- **Noticias**: búsqueda diaria, panel › Noticias para publicar o descartar, bloque en la portada y página propia (migración 0025). Cuatro noticias comprobadas preparadas.
- **Seguridad**: corregido un fallo que permitía agotar el cupo gratuito de la base de datos y otro que mostraba texto ajeno en el buzón; 0 vulnerabilidades en dependencias. Detalle en `docs/06-seguridad.md`.
- **Datos**: captura completa sin errores en local. CIS: sin barómetro nuevo (los estudios 3589 y 3591 son de otros temas).
- `check-site` recorre ocho páginas a la vez y comprueba también las imágenes.

## 22-12-2026 — PC nuevo, afiliación a la Seguridad Social, datos al día y dependencias (subido a GitHub el 23-12)
- **PC formateado:** reinstaladas las dependencias; los dos ficheros de claves de recuperación de la carpeta quedan ignorados por Git (`.git/info/exclude`).
- **Afiliación (3 estadísticas):** fallaba desde el 11-12 (casi todos los días) porque el enlace de «consulta guardada» PX-Web da 404 (el catálogo de datos.gob.es aún apunta a él). Ahora `pxweb.ts` pide la misma tabla oficial con su formulario y descarga el CSV. Octubre coincide con lo ya guardado (22.624.165 afiliados; 3.501.598 autónomos).
- **Datos (web de pruebas):** captura completa sin errores; BOE (15 a 22-12) y Consejo de Ministros revisados: 1 alerta del BOE y 3 del Consejo pendientes de revisión humana. CIS: el último barómetro sigue siendo el de noviembre (3587).
- **Dependencias** (solo versiones con 2 semanas o más): astro 7.4.14, @astrojs/cloudflare 14.4.10, wrangler 4.172.1, vitest 5.1.2. Quedan 5 avisos moderados (css-what, a través de astro/svgo).
- 374 pruebas; typecheck sin errores; compilación correcta.

## 03-12-2026 — Interior, listas de espera, copias, licencia, titular, revisión legal y CIS (publicado en pruebas, versión 14057f07)
- **Listas de espera (Sanidad):** informe de junio de 2026 descargado con autorización del propietario: 897.259 pacientes, 124 días de media, 20,9 % más de 6 meses. Cuadra con junio de 2025. El Ministerio ahora da los días sin decimales (margen de medio día en la comprobación). Nota: la diferencia con diciembre de 2025 que publica el informe (+43.750) usa la cifra inicial de diciembre (853.509), no la rectificada (853.740).
- **Llegadas irregulares (Interior):** lector de los informes que descargó el propietario (6 informes, 2021–2026), con comprobación de sumas, notas del Ministerio, una revisión (2024: +49) y una errata anotada (informe de 2023). Dos fichas nuevas, sin aprobar: últimos 12 meses (nov-2026: 51.934) y anual (T-066). Tarea del panel mensual (solo el informe de fin de mes).
- **Copia de seguridad:** la de esta noche no se guardó: la comprobación fallaba con la exportación de D1 aunque la copia era correcta. Corregida y probada (T-065). Copias: opción A (T-064).
- **Licencia MIT** del código (M-033); **titular** David Romero Bernal y correo de contacto (M-035).
- **Revisión legal conservadora** sin abogado (M-034): aviso legal y privacidad reforzados (evaluaciones y honor, réplica en 7 días, marcas, periodos electorales, responsabilidad editorial con IA, datos sensibles, brechas), registro de actividades de tratamiento. Falta la aprobación del titular.
- **Fichas:** se revisan todas antes de abrir (M-032); `preflight-production` lo comprueba, igual que la licencia.
- **CIS:** sin barómetro nuevo (comprobado); la tarea aparece sola el día 10 del mes siguiente al último barómetro.
- 371 pruebas; typecheck sin errores; recorrido de la web y del panel en local sin problemas.
- Con autorización del propietario («Sí, autorizo»): publicado en pruebas, junio de 2026 de listas de espera cargado (las 3 estadísticas), fichas de Interior cargadas sin aprobar, subido a GitHub (comprobaciones en verde) y copia de seguridad lanzada a mano: correcta (438 compromisos, 2.938 observaciones), cifrada y guardada hasta el 03-03-2027.

## 02-12-2026 — Plan de lanzamiento a coste cero, marca y kit de comunicación (publicado en pruebas, versión d8750a52)
- **Plan de lanzamiento** (`docs/16-plan-lanzamiento.md`) y **marca y comunicación** (`docs/17-marca-y-comunicacion.md`), pendientes de aprobación del propietario: lanzamiento en dos tiempos (apertura discreta y día de la toma de posesión), contactos, día D hora a hora, redes mínimas para poco tiempo (X y canal de WhatsApp, 20–30 minutos a la semana; el resto solo reservadas), biografías, nota de prensa con huecos, correos, 16 plantillas de publicaciones, respuestas tipo, calendario de 100 días y banco de ideas. Coste: 0 €.
- **Marca**: icono (lupa con tres barras, sin colores de partido), logotipos, foto de perfil, cabecera de redes e imagen para compartir, generados con `scripts/brand/generar-marca.py`.
- **Web**: caché de 5 minutos de las páginas públicas en Cloudflare (nunca el panel ni el buzón; solo actúa con dominio propio), icono de la web, vista previa al compartir (Open Graph), canal RSS `/novedades.xml`, páginas `/prensa` (cifras leídas de la base de datos al abrirla) y `/preguntas-frecuentes` (15 preguntas), enlaces en el pie y en el mapa del sitio, cabeceras de seguridad para los archivos estáticos (`public/_headers`). «Inicio» ya no aparece marcado en páginas que no son la portada.
- `check-site`: con `--admin` (servidor de desarrollo, que no aplica `_headers`) no exige cabeceras a los archivos de `public/`; en la web compilada sí.
- 362 pruebas; typecheck sin errores; recorrido de la web compilada (629 páginas, 19 descargas) y del panel en local (400 pantallas, 1.924 formularios) sin problemas.

## 02-12-2026 — Tres tareas del panel que faltaban (publicado en pruebas con el plan de lanzamiento, versión d8750a52)
- «Recorrer el panel de la web de pruebas con su sesión» (último punto de la Fase 17), «Revisar los textos de comparación entre INE y Eurostat» y «Decidir dónde se guardan las copias de seguridad»: estaban en TODO pero no en el panel, con instrucciones paso a paso.

## 02-12-2026 — Auditoría integral de seguridad, textos legales y tareas del propietario (publicado en pruebas, versión b0cedcb8)
- **Auditoría de seguridad** (docs/06-seguridad.md): panel, rutas camufladas hacia /admin, SQL, XSS, secretos en el repositorio y su historial, GitHub Actions, dependencias (`npm audit`: 0), cabeceras y CSP. Corregido:
  - `sanidad.ts` y `pensiones.ts` calculaban al cargarse una ruta de fichero con `import.meta.url`; en una prueba de la web compilada provocó un error 500 en `/admin/accion` (botones del panel). Ahora solo se calcula fuera de la web; prueba `workers-safe.test.ts` para todo el paquete de conectores.
  - `sameOrigin`: una cabecera `Referer` mal formada daba error 500; ahora se rechaza (403).
  - Turnstile: se comprueba también que el desafío se resolvió en esta misma web.
  - Páginas 404 y 500 propias en español (antes, la genérica en inglés).
  - `/.well-known/security.txt` (RFC 9116) y `SECURITY.md`: cómo avisar en privado de un fallo.
  - `check-site` comprueba además que el panel sin acceso nunca responde 500, la página 404 propia y `security.txt`.
- **Textos legales** (borrador, docs/08-legal.md § 4): aviso legal y condiciones de uso ampliados (naturaleza de las evaluaciones, IA con aprobación humana, prevalencia del dato oficial, enlaces, condiciones de uso, ley aplicable); privacidad y cookies (bases jurídicas, menores, registros técnicos, encargados Cloudflare y GitHub, copias cifradas de 90 días, transferencias, tabla de cookies); primera capa informativa en el buzón; pie con «Cookies» y aviso de que prevalece el dato oficial. Corregida una afirmación inexacta: la web no usa Cloudflare Web Analytics. «Código abierto» → «Código fuente» mientras el repositorio no tenga licencia.
- **Tareas del panel** con instrucciones paso a paso: verificación en dos pasos (GitHub y Cloudflare), avisos de seguridad y protección de `main` en GitHub, y la apertura al público dividida en pasos (dominio, titular, licencia, revisión legal, fichas pendientes, autorización; después Access, Turnstile, límite de peticiones y renovación del dominio). Nuevo campo `after`: una tarea aparece solo cuando sus requisitos constan como hechos. Retirada la tarea de las columnas de visados (resuelta).
- **Visados de obra nueva** (Ministerio de Transportes): columnas confirmadas con la tabla del CREM de Murcia y las cifras de 2024 del Ministerio; ficha y conector; 104 meses (2024 = 127.721). Aprobada por el propietario («Sí, autorizo») y publicada en pruebas: 51 estadísticas públicas. Enlazada con PP-VIV-0001 como contexto («Sí, enlázala»): anticipa las viviendas que se empezarán; un visado no es una vivienda terminada. 47 enlaces.
- 355 pruebas; typecheck sin errores; recorrido de la web compilada (627 páginas) y del panel en local (400 pantallas) sin problemas.

## 02-12-2026 — Cierre de la sesión
- Criminalidad: el Portal Estadístico de Criminalidad de Interior también bloquea a los clientes automáticos (403); no se elude y queda sin conector (T-061).
- Decisiones registradas: T-060 (pensión media) y T-061 (criminalidad). Actualizados PROJECT_STATUS, ROADMAP y TODO.

## 02-12-2026 — Pensión media de la Seguridad Social (publicada en pruebas, versión 777a8ee7)
- Lector propio de Excel moderno (.xlsx) sin dependencias (`xlsx.ts`).
- Conector `pensiones.ts`: lee la tabla por régimen y clase de los Excel mensuales «REG<AAAAMM>.xlsx» de la Seguridad Social, localizando todo por su texto (tres disposiciones distintas desde 2020). Programa `pensiones-extract` (descarga autorizada por el propietario): 76 meses, de agosto de 2020 a noviembre de 2026, con enlace y huella de cada Excel en `data/series/segsocial-pensiones.json`. El conector añade solo cada mes nuevo desde la página del último mes.
- Dos fichas nuevas (sin aprobar): pensión media contributiva del sistema (nov-2026 = 1.379,05 €/mes) y pensión media de jubilación (1.580,58 €/mes). Comprobación semanal; aviso si el último dato tiene más de 45 días.
- 12 pruebas nuevas (334 en total); typecheck sin errores; ficha y gráfica comprobadas en la web local.
- Publicada en pruebas con autorización del propietario («Sí, publícalas»): las dos fichas aprobadas a su nombre, 76 meses cada una; la web de pruebas tiene 50 indicadores.
- Enlace aprobado por el propietario («Sí, enlázala») y publicado en pruebas: PP-PEN-0001 («que las pensiones suban cada año con el IPC») muestra las dos pensiones medias como contexto, con la advertencia de que no miden por sí solas si la subida iguala al IPC. Registrado en el historial a su nombre; 46 enlaces en total.

## 02-12-2026 — Cierre de lo pendiente del plan sin aprobaciones (publicado en pruebas)
- Auditoría de citas `npm run verify-quotes -w @ag/commitments`: las 710 citas publicadas aparecen literalmente en su página del programa y la huella de los dos PDF es correcta.
- Fase 17 · pruebas de carga (`npm run load-test -w @ag/web`, solo contra la web local): sin errores con 20 visitas simultáneas. Optimizaciones (T-059): migración 0024 (vista de observaciones con índices, equivalencia comprobada dato a dato), recuento en una pasada y minigráficas de 7 años. «Indicadores»: 65 → 25 ms por visita; con 20 simultáneas, p95 1.037 → 479 ms.
- Nueva estadística (sin aprobar): salario medio por trabajador y mes (INE, Encuesta Trimestral de Coste Laboral; 2026-T2 = 2.512,68 €).
- Tarea mensual del panel «Pedir a Claude el barómetro del CIS del mes».
- Pendiente de decisión del propietario: pensión media (Excel mensual de la Seguridad Social; requiere permiso de descarga y un lector de .xlsx). Evidencias de partida (calendario nuclear, contratación en origen): no se pudieron identificar con certeza en el BOE; se registrarán al preparar la primera evaluación de esas promesas.
- Dependabot: no hay propuestas abiertas.
- 322 pruebas; recorrido de las páginas sin problemas. Publicado en pruebas con autorización del propietario: migración 0024 (equivalencia comprobada también en pruebas: 2.637 de 2.637), salario medio aprobado a su nombre (34 trimestres) y nueva versión de la web. La web de pruebas tiene 48 indicadores.

## 02-12-2026 — Preparación para abrir la web al público (Fase 18; publicada en pruebas, versión a3c69c43; producción sin tocar)
- Entorno de la web (`SITE_STAGE`): solo en producción se deja indexar y desaparece «Versión de desarrollo». Nuevos `/robots.txt` (fuera de producción lo bloquea todo; en producción solo el panel y la API) y `/sitemap.xml` (solo en producción). La web de pruebas y la local siguen igual (comprobado).
- Programa `preflight-production` (solo lee): lista de 10 puntos para abrir la web, con quién debe hacer cada uno. Hoy: 1 de 10 listo (marca de entorno de producción).
- Guía 08 y tarea única del panel «Decidir lo necesario para abrir la web al público» (dominio, titular, correo, revisión legal y qué hacer con las fichas pendientes de revisión).
- 322 pruebas; recorrido de las páginas sin problemas.

## 02-12-2026 — Vigilancia de los partidos descartada (T-058) y avisos por correo (publicado en pruebas, versión 6fbf9cd3)
- Comprobado: www.voxespana.es y www.congreso.es bloquean a los programas automáticos en todas sus páginas; www.pp.es lo permite. Vigilar solo al PP sería desigual: se descarta (T-058). La vigilancia automática queda en fuentes oficiales comunes (BOE y Consejo de Ministros).
- Guía 07 y tarea única del panel: activar el correo de aviso de GitHub cuando falle una tarea automática (gratis).
- 321 pruebas; recorrido de las páginas sin problemas.

## 02-12-2026 — Repaso de los programas completos: 19 promesas nuevas (publicadas en pruebas por delegación, M-028)
- Cobertura medida con el índice de medidas de cada programa: 192 de 237 medidas del PP y 73 de 115 de VOX ya tenían ficha. Leídas una a una las 87 restantes: la mayoría son declaraciones generales sin objetivo comprobable (no son promesas según la metodología).
- Lote 11: 19 promesas concretas con cita literal comprobada en su página (11 del PP: régimen común de financiación, castellano en el Congreso, «Tres años+» del alquiler, ahorro, impuestos autonómicos, PAC/POSEI en el presupuesto europeo, mujer rural, pagos por beneficios ambientales, Ucrania, Gibraltar, Cercanías y Rodalies; 8 de VOX: fiscalidad en zonas despobladas, silencio administrativo positivo, Mercosur, PAC, libre elección de centro, funcionarios de prisiones, OCON-Sur, reforma de RTVE).
- Publicadas en pruebas por delegación con el aviso «pendiente de revisión»: 438 promesas publicadas, 328 pendientes de la revisión del propietario.
- Técnico: desde el reinicio de la sesión, la subida de lotes a Cloudflare falla por la red (certificado interceptado en el entorno de trabajo); los programas envían ahora las mismas sentencias por la API normal, en trozos, cuando eso ocurre (`chunkStatements`, con prueba). No se ha desactivado ninguna protección.
- 321 pruebas.

## 02-12-2026 — Vigilancia de las referencias del Consejo de Ministros (publicada en pruebas)
- Conector `moncloa` (robots.txt de lamoncloa.gob.es no prohíbe nada): lee del índice la referencia más reciente y su «SUMARIO» (ministerio, tipo y título de cada asunto; no copia el desarrollo).
- Migración 0023 (`cm_alerts`) y programa `cm-daily` (con `--url` para leer una referencia concreta): alerta de toda iniciativa legislativa (proyecto o anteproyecto de ley, real decreto-ley) y de los asuntos que citan una norma vigilada. Añadido a la actualización diaria de GitHub y al catálogo de fuentes.
- Panel › **Alertas** (antes «Alertas del BOE»): sección del Consejo de Ministros con revisar/descartar; la tarea del panel y el resumen cuentan ambas. Corregido el tamaño de los títulos de las alertas.
- Probado: referencia real del 01-12-2026 (54 asuntos, sin iniciativas legislativas) y del 29-09-2026 en local (57 asuntos, 4 reales decretos-ley → 4 alertas, solo en la base local). 320 pruebas; recorrido de 563 páginas sin problemas. Publicada en pruebas con autorización del propietario: migración 0023, versión a8ab1d48; primera vigilancia en pruebas: referencia del 01-12-2026, 54 asuntos, sin alertas. Subida a GitHub.
- Las tareas programadas de GitHub ya se ejecutan solas: «Comprobaciones mensuales» (02-12-2026 05:38 UTC) y «Datos diarios» (07:59 UTC), ambas correctas.

## 02-12-2026 — Sistema de evaluación de promesas (publicado en pruebas)
- Propuestas en `data/evaluaciones/` con pruebas oficiales y programa `evaluations-load` (carga sin aprobar).
- Panel › **Evaluaciones**: cada propuesta junto al criterio de su metodología; «Aprobar» (aprueba también sus pruebas) o «Rechazar» con motivo; últimas decisiones. Tarea del panel mientras haya propuestas pendientes.
- Migración 0022: no se evalúa antes de la toma de posesión; estados afirmativos con prueba aprobada obligatoria; rechazos de solo inserción.
- Ficha pública: «Historial de evaluaciones» con estado, fechas, explicación y pruebas.
- Probado: 313 pruebas; en local, la base de datos rechazó una evaluación «en ejecución» por no haber toma de posesión; se aprobó y se rechazó una propuesta de prueba «no evaluable» (solo en la base local, PP-ADM-0016); recorrido de 563 páginas sin problemas. Publicado en pruebas con autorización del propietario: migración 0022 y versión a527aa39; subido a GitHub.

## 02-12-2026 — 4 estadísticas nuevas de Eurostat y tarea de los visados (aprobadas por el propietario y publicadas en pruebas)
- Jóvenes que ni estudian ni trabajan (15-29 años; desde 2021 por el corte de la EPA; 2025 = 11,5 %), paro de larga duración (desde 2021; 2026-T2 = 3,2 % de la población activa), personas sin atención médica por listas de espera (2025 = 1,5 %) y poder adquisitivo de los hogares (renta disponible real por habitante, 2026-T2 = 108,67 con 2010 = 100). Cada una con su control de actualización. Aprobadas por el propietario y cargadas en pruebas; la web de pruebas tiene 47 indicadores.
- Panel › Tareas: nueva tarea única «Confirmar los títulos de las columnas de la tabla de visados» y las tareas únicas se pueden cerrar con «Hecho»; la de Interior recuerda descargar también los informes de 2021-2025 la primera vez.

## 02-12-2026 — Construcción: lector de visados de obra (pendiente de confirmar las columnas)
- Descargada con autorización la tabla 6 de visados de dirección de obra (09010600.xls, 1,1 MB; fuera de Git). Lector nuevo (`visados.ts`): valida el título y, en cada mes, las sumas de la tabla (total = obra nueva + ampliación + reforma; obra nueva = sus tres destinos). 418 meses (nov-1991 a ago-2026), todas las sumas cuadran y los meses de cada año suman la fila anual. 2025: 166.426 viviendas en total; 139.016 en la columna que por las sumas es «obra nueva».
- Las cabeceras de las columnas están en una imagen del fichero: no se registra ninguna ficha hasta que el propietario confirme los títulos.

## 02-12-2026 — Autónomos y tarea de plazos vencidos (aprobados por el propietario y publicados en pruebas)
- Nueva serie de la Seguridad Social: trabajadores autónomos afiliados (RETA, incluido el SETA), suma exacta de dos columnas oficiales del fichero que ya se usaba. Oct-2026 = 3.501.598; desde 2018. Aprobada por el propietario y cargada en pruebas (106 meses); versión ea503b52. La web de pruebas tiene 43 indicadores.
- Nueva tarea del panel «Revisar las promesas cuyo plazo ha vencido»: aparece cuando, tras la toma de posesión, vence el plazo propio de una promesa sin estado final (M-031: un plazo vencido no cambia el estado solo).
- Comprobada la actualización diaria en GitHub con el código nuevo (ejecución manual): cada estadística respeta su ritmo; entró el avance del IPCA de noviembre. Los horarios programados de GitHub siguen sin ejecutarse (0 ejecuciones programadas en el repositorio).
- Construcción: localizada la tabla de visados de obra nueva del Ministerio (09010600.xls, 1,1 MB); el propietario autorizó descargarla.

## 02-12-2026 — Registro de actualización de los datos y tareas del propietario en el panel (publicado en pruebas)
- Petición del propietario: cada estadística tiene ahora su propio control (ritmo de comprobación según su organismo, calendario de publicación y antigüedad máxima antes de avisar), calibrado con el retraso real de las 42 series.
- Panel › **Datos**: registro de todas las estadísticas con su estado (al día, posible retraso, error…), último dato, última y próxima comprobación, y aviso si la actualización automática deja de ejecutarse.
- Panel › **Tareas**: tareas periódicas del propietario con instrucciones paso a paso y botón «Hecho» (informe quincenal de Interior, comprobar el informe de listas de espera, revisar fichas, frases dudosas, alertas del BOE, estadísticas con aviso y la toma de posesión, que se cierra sola). El resumen del panel muestra cuántas tocan.
- Migración 0021. Hallazgo: la actualización diaria programada de GitHub no se ha ejecutado sola ninguna vez (solo a mano el 01-12-2026); el nuevo aviso del panel lo vigilará.
- 299 pruebas; recorrido de 563 páginas sin problemas. Publicado en pruebas con autorización del propietario: migración 0021, 42 controles cargados (todos «al día»), versión 54668fdd; subido a GitHub.

## 02-12-2026 — 40 enlaces nuevos entre promesas y estadísticas (aprobados por el propietario y publicados en pruebas)
- 32 promesas enlazadas con su estadística oficial (2 de relación directa y 38 de contexto, cada una con una nota de qué mide). Mismo trato a PP y Vox cuando prometen lo mismo.
- Antes solo había 4 enlaces; ahora hay 44. Registrados en el historial a nombre del propietario. Probado en local: 291 pruebas; recorrido de 563 páginas sin problemas.

## 02-12-2026 — Aviso de seguridad en una dependencia de las herramientas (ws) corregido
- Las comprobaciones de GitHub fallaban desde el 01-12-2026 por un aviso alto en `ws` (≤ 8.22.2), que usan por dentro wrangler y miniflare. Con autorización del propietario se fuerza `ws` 8.23.0 (T-055).
- Comprobado: `npm ci`, 291 pruebas, fichas válidas, tipos, compilación, `npm audit` sin avisos, servidor local, recorrido de 563 páginas y despliegue en pruebas (versión 2c19c703).

## 02-12-2026 — Listas de espera quirúrgica (Ministerio de Sanidad), aprobadas por el propietario y publicadas en pruebas
- Descargados con autorización del propietario 10 informes semestrales SISLE-SNS (jun-2021 a dic-2025 rectificado) y la nota aclaratoria de la rectificación (fuera de Git).
- Programa `sanidad-extract`: lee la fila TOTAL de cada informe, cruza 8 informes con el del año anterior (todo cuadra) y guarda las cifras con enlace, página y huella del PDF en `data/series/sanidad-listas-espera.json`. Segunda lectura independiente con otra biblioteca: coinciden las 10 filas.
- Conector `sanidad` y 3 fichas (sin aprobar): pacientes en espera de una operación (853.740 en dic-2025), tiempo medio de espera (122 días) y porcentaje con más de 6 meses (21,6 %).
- Consultas con el especialista: no se publican porque las cifras nacionales solo están en gráficos.
- 291 pruebas; recorrido de 563 páginas sin problemas. Aprobadas por el propietario y cargadas en pruebas (10 semestres cada una). La web de pruebas tiene 42 indicadores publicados.

## 02-12-2026 — Digitalización: 3 indicadores de Eurostat (aprobados por el propietario y publicados en pruebas)
- Comprobados en directo con datos de España: trámites con la Administración por internet (2022-2025; 62,6 % en 2025; desde 2022 por cambio de definición), empresas que usan inteligencia artificial (2021-2025 sin 2022; 20,3 % en 2025) y especialistas en tecnologías de la información (2021-2025 por corte de serie; 4,8 % del empleo en 2025).
- Descartados por tener poco margen de cambio: cobertura de banda ancha de 1 Gbps (94,9 % de los hogares) y personas que nunca han usado internet (2,7 %).
- Probado en local: 287 pruebas; recorrido de 563 páginas sin problemas. Aprobados por el propietario y cargados en pruebas (4, 4 y 5 años de datos).

## 02-12-2026 — M-031 aprobada con cambios y pantalla «Legislatura» del panel (publicado en pruebas)
- Publicado en pruebas: migración 0020, hitos del Real Decreto 806/2026 a nombre del propietario, legislatura de referencia XVI, 6 metodologías v2 aprobadas y despliegue. Comprobado en la base de datos de pruebas. 287 pruebas; recorrido de 563 páginas sin problemas.
- El propietario aprueba M-031 con cambios: la cuenta del mandato, los plazos y la suma de viviendas empiezan el día de la toma de posesión (el primer mes de viviendas, en proporción a sus días).
- Nueva pantalla del panel «Legislatura»: lista de hitos y formulario para anotar la toma de posesión y otros hitos con su enlace al BOE (solo administradores; anotar de nuevo sustituye sin borrar). Pruebas nuevas.

## 02-12-2026 — Reloj de la legislatura, plazos y barra de ritmo (en local, pendiente de aprobación)
- Ideas tomadas de otra web de seguimiento de promesas, adaptadas a nuestras reglas (sin «medidas estrella» elegidas a mano ni datos de prensa).
- Fechas oficiales comprobadas en el BOE: Real Decreto 806/2026 (BOE-A-2026-20742): elecciones el 29-11-2026 y constitución de las Cortes el 23-12-2026.
- Migración 0020 (hitos de la legislatura con fuente propia, solo inserción) y programa `npm run legislature -w @ag/commitments`.
- Portada: «El reloj de la legislatura». Fichas: cuenta atrás del plazo y, en el millón de viviendas, barra de avance hacia la meta con referencia lineal y contexto de los últimos 12 meses.
- Metodologías versión 2 de 6 compromisos (plazos calculables y meta numérica). Aprobadas solo en local con el usuario de prueba.
- 284 pruebas; recorrido de 563 páginas sin problemas; móvil sin desplazamiento lateral.

## 02-12-2026 — Producción industrial, compraventa de viviendas e hipotecas (aprobadas por el propietario y publicadas en pruebas)
- 3 series mensuales del INE comprobadas en directo (datos hasta septiembre de 2026, provisional): producción industrial, variación anual corregida de calendario (IPI14424, 2,1 %); compraventa de viviendas (ETDP1510, 54.548); hipotecas sobre viviendas (HPT34618, 46.469). Usan el conector del INE que ya existía.
- Probado en local: 274 pruebas; recorrido de 563 páginas sin problemas. Aprobadas por el propietario y cargadas en pruebas (105 meses cada una, ene-2018 a sep-2026; las hipotecas fallaron una vez por la red y se cargaron al reintentar). La web de pruebas tiene 36 indicadores publicados.
- Listas de espera sanitarias: el Ministerio de Sanidad solo las publica en PDF, dos veces al año; el último dato es de diciembre de 2025 (rectificado en septiembre de 2026). Sin conector automático; ver docs/10-conectores.md.

## 02-12-2026 — Conectores de paro registrado y afiliación (aprobados y publicados en pruebas) y principio M-030
- Principio del propietario M-030: toda la web se centra en cómo cambia el país entre un Gobierno y otro, con las promesas electorales en el centro y lo que más preocupa a la gente.
- Conectores nuevos `segsocial` (afiliados medios: total y extranjeros, desde 2018) y `sepe` (paro registrado, suma de municipios, desde 2019), con pruebas. Ficheros descargados con autorización del propietario (fuera de Git). Probado en local: oct-2026 afiliados 22.624.165; paro registrado 2.419.035.
- Llegadas irregulares: sin vía automática legítima (Interior bloquea a los robots; ACNUR prohíbe su API). Ver docs/10-conectores.md.
- 274 pruebas; recorrido de 554 páginas sin problemas.

## 02-12-2026 — Estadísticas que el Gobierno puede mover (M-029)
- Aprobadas por el propietario y publicadas en pruebas las 20 fichas del día (datos cargados; el Gini falló una vez por la red y se cargó al reintentar).
- Criterio del propietario (M-029): datos que cambian rápido y preocupan. Desactivadas en pruebas (con registro en el historial) 4 de largo plazo y retiradas del catálogo. Añadidas y aprobadas 6 nuevas de Eurostat comprobadas en directo: precio de alimentos, alquiler, electricidad y carburantes (mensuales), inflación subyacente (mensual) y salarios por hora (trimestral).
- La web de pruebas tiene ahora 30 indicadores oficiales publicados. Versión 13c4e6f3 con la portada por temas.

## 02-12-2026 — Estado del país: 20 indicadores nuevos (pendientes de aprobación del propietario)
- 20 series de Eurostat comprobadas en directo el 02-12-2026 (todas con datos de España): precio de la vivienda, sobrecarga por coste de la vivienda, Gini, S80/S20, riesgo de pobreza o exclusión (total y menores), paro juvenil, tasa de empleo 20-64, temporalidad, inmigración anual, solicitudes de asilo, gasto sanitario, abandono escolar, estudios superiores 25-34, déficit público, PIB per cápita real, presión fiscal, fecundidad, precio de la electricidad de los hogares y gasto en I+D.
- El catálogo admite series anuales y semestrales. Fichas registradas SIN aprobar; documento de fichas regenerado.
- Portada: cada tema muestra «Qué dicen los datos» (sus indicadores) y «Qué se prometió» (6 compromisos y enlace a todos); el bloque final se llama «El estado del país en datos» y agrupa los indicadores por tema en el orden del CIS.
- Probado en local con los datos reales (aprobación de prueba solo en local): 270 pruebas; recorrido de 539 páginas sin problemas.

## 02-12-2026 — Últimos lotes (09 y 10): todas las frases candidatas clasificadas
- Lote 09 (ciencia, medio ambiente, agricultura, territorio, UE, exterior, industria): 101 frases → 32 fichas, 1 ya registrada, 64 vagas.
- Lote 10 (frases sin área): 181 frases → 67 fichas (entre ellas: redes sociales para menores de 14 años, desórdenes públicos, Ley de Nacionalidad, cuidados paliativos, protección civil, lobbies, secretos oficiales), 8 ya registradas, 92 vagas.
- Publicadas por delegación (M-028) en pruebas: 99 fichas. Estado en pruebas: 419 compromisos publicados, 309 pendientes de revisión del propietario, 0 frases sin clasificar y 3 dudosas.
- Nota: en estos dos lotes se leyeron las medidas completas solo donde había frases cortadas o dudas; el resto se basó en las frases detectadas por el buscador.
- 270 pruebas; recorrido de 479 páginas y 400 pantallas del panel sin problemas.

## 01-12-2026 — Publicación directa con revisión posterior (M-028) y lote 08
- Decisión del propietario M-028: publicar directamente las fichas preparadas y revisarlas después.
- Migración 0019: registro de solo inserción `commitment_reviews` (publicación delegada / revisión humana) y vista `v_pending_review`. Script `publish-delegated` (por bloques de 10, con reintento ficha a ficha).
- Web: aviso «pendiente de revisión» en la ficha y en las tarjetas; columna `pendiente_revision` en los datos abiertos; la metodología pública explica la excepción (las evaluaciones siguen exigiendo aprobación previa).
- Panel: «Publicadas pendientes de tu revisión» por áreas con «Marcar como revisadas» y botón en cada ficha.
- Lote 08 (justicia, administración, seguridad, transporte, cultura, defensa y energía): 164 frases → 67 fichas (17 con frases del programa no detectadas), 3 de promesas ya publicadas, 0 dudosas, 86 vagas.
- 270 pruebas; recorrido de 379 páginas y 400 pantallas del panel sin problemas (local, con 297 fichas publicadas por delegación).

## 01-12-2026 — Lote 07 (familia, servicios sociales, igualdad y pensiones) preparado en local
- 67 frases clasificadas → 25 fichas nuevas en revisión (6 con frases del programa no detectadas), 8 frases de promesas ya registradas (entre ellas, dos que coinciden con PP-FIS-0010 y PP-FIS-0011), 1 dudosa (VOX: qué «leyes» derogar) y 40 vagas.
- Pendiente para el lote «sin área»: la medida PP 168 (redes sociales y menores) y la PP 110 (mayores).

## 01-12-2026 — Lote 06 (sanidad y educación) preparado en local
- 74 frases clasificadas → 41 fichas nuevas en revisión (18 citan frases del programa no detectadas por el buscador, comprobadas literalmente), 1 frase de promesa ya publicada (VOX-SAN-0001) y 36 vagas; sin dudosas.
- Para los lotes siguientes: las medidas PP 224 y 226 y VOX 67, 69, 71, 72 y 73 están en otras áreas; la libre elección de centro de VOX (67) deberá enlazarse con VOX-EDU-0005.

## 01-12-2026 — Lote 05 (inmigración y empleo) preparado en local
- Con el criterio M-027 y leyendo cada medida completa del programa: 104 frases clasificadas → 64 fichas nuevas en revisión (25 citan frases que el buscador no había detectado, comprobadas literalmente en su página), 10 frases de promesas ya publicadas, 1 dudosa (VOX, «invasores») y 49 vagas. Medidas parecidas agrupadas (p. ej., la protección de fronteras con las Fuerzas Armadas de VOX reúne las medidas 1 y 88).
- Pendiente para los lotes siguientes: el resto de la medida 46 del PP (menores: 72 horas, delito de fraude de edad) está en otra área y no se ha tocado aquí.
- 268 pruebas; recorrido de 70 páginas y 323 pantallas del panel sin problemas.

## 01-12-2026 — Lote 04, «Mi criterio» y correcciones en pruebas
- Con autorización del propietario: migración 0018, versión cff15739, lote 04 en revisión (13 fichas). Las 4 correcciones de citas, aprobadas por el propietario en la conversación, se aplicaron a su nombre (5 correcciones públicas en total). Los archivos de data/ coinciden con la base de pruebas (sync: 110 sin cambios).

## 01-12-2026 — Dudosas resueltas con el criterio del propietario, «Mi criterio» y revisión de citas publicadas
- Criterio del propietario (M-027) aplicado a las 10 dudosas: 9 pasan a 13 fichas concretas con título claro (lote 04: juicios rápidos, narcopisos, prevención en colegios, fiscalidad agravada a compradores no comunitarios, ITP joven con las comunidades, regla de financiación del gasto, segunda prórroga presupuestaria, Autoridad de Transparencia, Pacto Verde, Plan de Reindustrialización, educación 0-3, cotización por cuidado de hijos, plan de natalidad). Queda 1 dudosa (VOX, «ayuda en el hogar»: no se sabe qué se bonifica).
- Al leer las medidas completas se vio que el buscador por reglas no detectó algunas frases concretas: `prepare-batch` admite ahora citas tomadas del programa (`programa: true`), comprobando que están literalmente en esa página.
- Migración 0018 y bandeja: «Mi criterio» en cada medida (instrucción del propietario al asistente; no revisa ni publica), pestaña «Con tu criterio» y script `npm run criteria` para leerlas.
- Revisión de las 110 fichas publicadas: 4 citas a corregir (VOX-FIS-0002 cortada antes de «de nueva construcción»; PP-VIV-0002 con el título pegado; PP-JUS-0005 y PP-ADM-0001 eran el título en mayúsculas). Preparadas en `data/correcciones/2026-12-01-citas.json` con el script `apply-corrections` (probado en local); pendientes de la aprobación del propietario. PP-FIS-0005 se mantiene: su única fuente es el título en mayúsculas.
- 268 pruebas; recorrido de 70 páginas y 257 pantallas del panel sin problemas.

## 01-12-2026 — Lote 03 cargado en pruebas
- Con autorización del propietario: 63 fichas en revisión y 165 frases clasificadas en la web de pruebas. Comprobado: 47 compromisos publicados (el propietario publicó el lote 02), 63 en revisión, 1 corrección pública (PP-PEN-0001, páginas 42–43).

## 01-12-2026 — Lote 03 (economía y fiscalidad) preparado en local
- 165 frases clasificadas → 63 fichas nuevas en revisión (fiscalidad, administración pública, justicia, economía, servicios sociales, política territorial, energía, pensiones y otras), 3 frases de promesas ya publicadas, 6 dudosas y 80 vagas. Las medidas parecidas se agrupan (p. ej., la reforma de los Reglamentos de las Cámaras reúne tres frases; las subvenciones, dos).
- `prepare-batch`: `recorte` (parte literal de la frase, para quitar títulos o números de página pegados), plazo propio («antes de 2029») y fuentes adicionales (Congreso, Senado, Consejo de la UE).
- Comprobado en local: recorrido de 70 páginas y 245 pantallas del panel sin problemas. Lote 02 ya está en la web de pruebas (versión c752a40e).

## 01-12-2026 — Preselección de candidatos y publicación por lotes (M-025, M-026)
- Migración 0017: clasificación de las frases pendientes por el asistente (clara / dudosa / vaga), con reglas: una clara apunta a una ficha del mismo partido aún no publicada; dudosa y vaga sin ficha exigen motivo; nada cambia tras la revisión humana.
- Scripts `prepare-batch` (lote → fichas + metodologías con citas copiadas literalmente de las frases extraídas) y `triage-load`.
- Bandeja: pestañas por clasificación (las dudosas primero) y la clasificación de cada frase. Panel › Compromisos: «Lotes preparados» con botón de publicación por área (cada ficha en su propia operación; cierra sus frases a nombre de quien publica).
- Ficha pública: las frases vagas se muestran plegadas como «Otras declaraciones relacionadas» (no cuentan ni se evalúan). Componente `StatementQuote`.
- Lote 02 (vivienda y medidas que salían en esa área): 77 frases clasificadas → 27 fichas nuevas (13 de vivienda, 3 de fiscalidad, 2 de energía, 2 de justicia, 2 de servicios sociales, empleo, seguridad, inmigración, agricultura y política territorial), 10 frases de promesas ya publicadas, 4 dudosas y 12 vagas. Probado en local (publicación de los lotes de Energía y Seguridad en la base local). 265 pruebas; recorrido de 70 páginas y 181 pantallas del panel sin problemas.

## 01-12-2026 — Correcciones públicas desde el panel y citas de dos páginas
- Migración 0016: página final de una cita (`page_end`), con regla de que sea posterior a la inicial; una cita aprobada de un compromiso publicado solo cambia con una corrección pública registrada en la misma operación (como el compromiso); la vista pública de correcciones incluye las de citas con su código.
- Ficha pública, panel y datos abiertos muestran «páginas 42–43» cuando la cita continúa (nueva columna `pagina_fin` en «declaraciones»). La ficha avisa «Corregido el…» también cuando se corrige una cita.
- Panel: «Corrección pública» en cada compromiso publicado (texto, objetivo, plazo, fecha límite, condición, administración) y en cada cita (cita, página, página final, segundo, contexto). Solo editor o administrador; motivo obligatorio (se publica); corrección + cambio + historial en una sola operación. `/correcciones` enlaza al buzón y marca las correcciones de citas.
- Archivo `PP-PEN-0001.json` con `pagina_fin: 43`. Probado en local: corrección «página 42 → páginas 42–43» visible en la ficha y en /correcciones. 254 pruebas.
- Decisiones del propietario sobre los candidatos: M-025 (preselección por Claude, publicación por lotes del propietario) y M-026 (frases vagas como contexto).

## 01-12-2026 — Buzón activado en pruebas
- El propietario creó la protección Turnstile y guardó la clave secreta en Cloudflare (comprobado: existe `TURNSTILE_SECRET`); clave pública añadida a la configuración de pruebas y publicada (versión 6d4c045d). Falta el envío de prueba del propietario en la web de pruebas.

## 01-12-2026 — Fase 15: buzón ciudadano y textos legales en borrador
- Decisiones del propietario: dominio más adelante (M-021); aviso legal con su nombre y correo (M-022, se facilitarán antes de abrir la web); buzón con correo opcional, borrado a 180 días y Turnstile (M-023); estadísticas sin cookies (M-024).
- Buzón `/buzon`: tipo, explicación obligatoria, fuente recomendada, correo opcional con aceptación expresa, campo trampa, Cloudflare Turnstile (comprobación en el servidor), límite de 5 envíos al día por conexión (huella cifrada con secreto y día; no guarda la IP). Cerrado mientras no haya claves de Turnstile.
- Migración 0015: el contenido enviado no se modifica; los datos personales solo se pueden borrar; moderar exige usuario activo y motivo para rechazar o spam; el plazo de borrado no se alarga.
- Panel `/admin/buzon` (moderar, borrar el correo al momento) y aviso en el resumen. Borrado automático diario de datos caducados (tarea «Datos diarios»).
- Páginas `/aviso-legal` y `/privacidad` en BORRADOR, con huecos visibles para el titular y aviso de revisión profesional; enlazadas en el pie.
- CSP: se permite solo el script y el marco de `challenges.cloudflare.com` (Turnstile). Comprobado con la versión compilada: carga sin errores. 246 pruebas; prueba integral de 66 páginas sin problemas. Guía 05 para activar el buzón.

## 01-12-2026 — Viviendas terminadas: datos cargados y enlace preparado
- El propietario aprobó y publicó las fichas `mivau-viviendas-terminadas` y `mivau-viviendas-libres-iniciadas`. Datos cargados en pruebas: 102 meses (2018-01 a 2026-06). Comprobación: 2024 terminadas = 100.980 y libres iniciadas = 112.220 (+ 23.967 protegidas iniciadas de la nota oficial = 136.187, la cifra del Ministerio).
- Leyenda de las gráficas: «punto hueco» incluye también los datos estimados.
- Script `npm run link-indicators`: añade enlaces de indicadores a compromisos ya publicados sin tocar su texto, citas ni estado, con registro en el historial. Ficha PP-VIV-0001 con «viviendas terminadas» (directa) e «iniciadas» (contexto). Aprobado por el propietario y aplicado en pruebas (2 enlaces registrados en el historial a su nombre); publicada la versión 29b3900e.

## 01-12-2026 — Limpieza de duplicados en la bandeja de candidatos (petición del propietario)
- Criterio del propietario: no se registran dos medidas duplicadas; si una promesa se repite, se enlazan varias declaraciones.
- Análisis con los programas reales: casi no hay repeticiones entre medidas distintas; el «ruido» era que el título de cada medida y sus frases salían como candidatos separados.
- La bandeja revisa ahora por MEDIDA: una tarjeta con el título como frase principal y las demás frases debajo (con su página). Acciones: «Aceptar como una sola medida» (la principal + declaraciones adicionales; las intenciones se descartan con motivo), «Rechazar la medida», «Es otra declaración de PP-XXX» (si ya está registrada) y, frase a frase, «No es repetición: separar».
- Repeticiones entre medidas distintas del MISMO partido: regla estricta y determinista calculada al cargar los candidatos (nunca entre partidos). Encontrada 1 en el PP (continuación de la medida 108 en la página siguiente).
- Migración 0014: enlace entre repeticiones con reglas (mismo partido, un solo nivel, definitivo tras revisar). PP: 237 medidas a revisar en lugar de 732 frases; 10 ya registradas; 42 frases sueltas al final.
- Verificadas en las notas oficiales del Ministerio las cifras de 2024 de la ficha de vivienda (100.980 terminadas; 14.371 protegidas; 89.320 en 2023). 234 pruebas; prueba integral del panel sin problemas.

## 01-12-2026 — Indicador de viviendas terminadas (Ministerio de Vivienda), pendiente de aprobación
- Descargados con autorización los 3 ficheros oficiales (fuera de Git, con su huella).
- Lector propio de Excel antiguo (.xls), sin dependencias, comprobado celda a celda contra xlrd con los ficheros reales (42.908 celdas, 0 diferencias); conector `mivau` que extrae el total nacional mensual y valida título y meses.
- Fichas nuevas `mivau-viviendas-terminadas` (libres estimadas + protegidas con calificación definitiva; 2024 = 100.980, igual que el Ministerio) y `mivau-viviendas-libres-iniciadas` (contexto). Registradas SIN aprobar en local y en pruebas; documento de fichas regenerado.
- Prueba en vivo correcta (enero de 2018 a junio de 2026). 223 pruebas superadas.
- Corrección antes de la aprobación: se quitó de las fichas una afirmación no comprobada sobre el origen de la estimación de vivienda libre; ahora remiten a la metodología oficial enlazada.
- Copia de seguridad: el propietario creó la clave; primera copia correcta (01-12-2026, 140 KB, todos los pasos en verde).

## 01-12-2026 — Copia de seguridad diaria cifrada (T-053)
- Tarea `copia-seguridad.yml` (03:30 UTC): exporta la base de pruebas, comprueba que se puede restaurar (`packages/db/scripts/verify-backup.mjs`), la comprime, la cifra con AES-256 (clave en el secreto `BACKUP_PASSPHRASE`), comprueba que se descifra igual y la guarda 90 días como archivo de GitHub Actions (acción fijada por huella, v7.0.2).
- Probado en local con la base de pruebas real: exportación de 1,3 MB, cifrado y descifrado idénticos, y restauración completa (20 compromisos, 22 declaraciones, 422 datos, 933 candidatos, 108 registros de historial, 59 reglas). Ficheros de prueba borrados.
- Guía `docs/guias/04-copias-de-seguridad.md` para crear la clave y restaurar. Falta que el propietario cree la clave.

## 01-12-2026 — wrangler 4.164.0
- Actualizado wrangler (herramienta de publicación) de 4.162.0 a 4.164.0 (publicada el 17-11-2026), con autorización del propietario; arrastra workerd y miniflare del 17-11. Comprobación completa (tipos, 217 pruebas, compilación) y prueba integral sin problemas.
- Detectado: dependencias indirectas con menos de 14 días (wrangler 4.169.1 y 4.168.0 dentro del adaptador de Cloudflare). Fijarlas reescribía miles de líneas del fichero de versiones; se deshizo y queda anotado en TODO (cumplen la regla el 13-12-2026).

## 01-12-2026 — Prueba integral del panel y fuente de viviendas terminadas
- `npm run check-site -- --admin` (solo en desarrollo): recorre 128 pantallas del panel y 1.717 formularios sin enviar ninguno; comprueba `no-store`, `noindex`, el bloqueo de Intro, que /admin/accion rechaza formularios de otra web (403) y que no responde a GET (405). Sin problemas.
- Localizada la fuente oficial de viviendas terminadas (Ministerio de Vivienda, boletín estadístico): ficheros, tamaños y fecha de actualización en `SOURCES.md`. No se ha descargado nada (requiere permiso).

## 01-12-2026 — Fase 17 (primera parte): seguridad y prueba integral
- CSP con huellas en todas las páginas (Astro `security.csp`): solo se ejecuta el código de la propia web; los scripts del modo claro/oscuro pasan a `src/inline/` con su huella calculada al compilar.
- Cabeceras de seguridad en todas las respuestas: sin marcos de otras webs, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` y HSTS.
- Prueba integral `npm run check-site`: 57 páginas y 8 descargas recorridas sin problemas; `/admin` no se abre sin acceso.
- `docs/06-seguridad.md` corregido al estado real (consultas SQL, CSRF, panel). `npm audit`: 0 vulnerabilidades. 217 pruebas superadas.

## 01-12-2026 — Datos abiertos (RNF-6) y texto legal precisado
- Página pública `/datos` y descargas `/datos/<conjunto>.csv|json` de compromisos, declaraciones, indicadores y datos de los indicadores.
- Solo vistas públicas y columnas elegidas una a una (nunca usuarios, notas internas ni candidatos). CSV RFC 4180 con UTF-8 y protección contra fórmulas; JSON con metadatos (licencia, columnas, fecha). Licencias: CC BY 4.0 para los datos propios; citas breves con fines de análisis; estadísticas del organismo citando la fuente.
- Enlazada en la portada y en el pie. 213 pruebas superadas. Publicada en la web de pruebas.
- `docs/08-legal.md`: la web no publica estimaciones ni intención de voto; sí datos del CIS sobre problemas (M-019).

## 01-12-2026 — Fase 14: bandeja de revisión de candidatos
- Migración 0013 (solo añade): cada candidato guarda documento, página y medida; reglas en la base de datos: la cita no se edita, solo revisa un usuario activo, rechazar exige motivo, una revisión no se repite y los candidatos no se borran.
- Script `npm run candidates-load` (carga «pendientes», sin duplicar si se repite) y pantalla `/admin/candidatos`: agrupados por medida, por áreas en el orden del CIS, con enlace a la página exacta del programa, cifra, plazo, condición y aviso de posibles duplicados; acciones aceptar, rechazar (con motivo) y duplicado, registradas en el historial.
- Seguridad del panel: la tecla Intro ya no envía ningún formulario de acción (se detectó que aceptaba por error en la prueba local); prueba automática que lo vigila en todos los formularios.
- El buscador ignora las líneas de índice del documento.
- Base de pruebas: migración 0013 aplicada y 933 candidatos cargados (732 PP, 201 VOX), todos pendientes. Publicado (versión 6246dabe). 209 pruebas superadas.

## 01-12-2026 — Fase 13 (primera parte): buscador de candidatos solo con reglas (en local)
- Decisión del propietario: solo reglas, sin IA y sin coste (M-018).
- `packages/commitments/src/candidates.ts` y script `npm run candidates`: divide el documento en medidas y frases, las clasifica con reglas fijas según la metodología (promesa, condicionado, intención), extrae cifra, plazo y condición, propone un área y avisa de posibles duplicados del mismo partido.
- Probado con los programas de 2026: reconoce 21 de los 22 compromisos ya registrados y encuentra unas 320 medidas para revisar. Resultados en `data/raw/candidatos/` (fuera de Git). Documento `docs/15-buscador-candidatos.md`. 199 pruebas superadas.

## 01-12-2026 — Fase 12: comparador PP y VOX
- Nueva página `/comparador` (enlazada en el menú y en la portada): resumen por partido (propios, compartidos, áreas y estados) y una fila por área con tres columnas: PP, «de los dos» y VOX.
- Reglas: solo son «de los dos» los compromisos compartidos confirmados por una persona (RF-9.1); estar en la misma fila no implica equivalencia; se muestra la responsabilidad (hoy electoral) y la ejecutiva se indicará cuando el BOE publique la composición del Gobierno (RF-9.2); sin puntuaciones ni clasificaciones entre partidos; partidos en orden alfabético y sin colores.
- Probado en escritorio y móvil; 183 pruebas superadas.
- Aprobado por el propietario y publicado en la web de pruebas (versión d7da97de) junto con la portada del CIS completa.

## 01-12-2026 — Portada: lista completa del CIS
- Descargados con autorización los documentos oficiales del barómetro de noviembre (estudio 3587: frecuencias y desglose sociodemográfico) y de la macroencuesta preelectoral (estudio 3584), fuera del repositorio y con su huella SHA-256.
- La macroencuesta no incluye preguntas sobre problemas; se descarta para la portada.
- «Lo que más preocupa» muestra ahora todas las áreas con compromisos, ordenadas por el CIS, con dos barras (problema de España y le afecta personalmente) y una gráfica por edad con escala común. Pensiones aparece con 1,8 % y 5,0 % (13,7 % entre 65 y 74 años).
- Cifras extraídas automáticamente del texto oficial y comprobadas contra los dos documentos; nueva versión del fichero `data/portada/cis-barometro-2026-11.json` (formato 2), aprobado por el propietario. Metodología actualizada (M-017). 179 pruebas superadas.

## 01-12-2026 — Fase 5: diseño visual
- Elegida por el propietario: modo oscuro por defecto con botón «Modo claro», letra serif en títulos (propuesta A) y estilo de paneles muy gráfico.
- Portada nueva: estado global de los compromisos (barra por estados con icono y texto), cifras clave, «Lo que más preocupa» según el barómetro del CIS con los compromisos de cada tema, todos los temas y los indicadores oficiales con minigráfica.
- Compromisos e indicadores en paneles con dibujo propio del área, minigráfica oficial (últimos 5 años) y estado. Ficha de compromiso: arriba lo esencial (estado, plazo, tipo, quién debe hacerlo, fuente, cita y gráfica oficial); debajo, la explicación completa.
- 26 dibujos de línea propios (uno por área). Panel privado con el mismo tema.
- Datos del CIS (estudio 3587, nota del 23-11-2026) en `data/portada/`, comprobados en cis.es y **aprobados por el propietario** junto con la relación problema → área. Nueva sección de metodología «Cómo se eligen los temas destacados».
- Contraste comprobado automáticamente en los dos modos; revisado en escritorio y móvil (sin desplazamiento lateral). 178 pruebas superadas.
- Publicado en la web de pruebas (versión 8954ab05) con autorización del propietario; sigue protegida por Cloudflare Access.

## 01-12-2026 — Fase 6: panel privado de administración
- Panel `/admin`: resumen, compromisos (aprobar, publicar, rechazar, archivar), metodologías, indicadores, alertas del BOE (revisar/descartar), estado del sistema, historial, usuarios (alta por administrador) y configuración (lectura).
- Seguridad: Cloudflare Access + verificación propia del token (firma RS256, audiencia, emisor, caducidad) + usuario activo en la base de datos y rol; formularios solo desde la propia web; sin Access configurado el panel no se abre; atajo de desarrollo solo en local.
- Cada acción es una transacción con su registro en el historial; la base de datos sigue imponiendo sus reglas (si impide algo, se muestra el motivo y no queda nada a medias).
- Código de aprobación compartido con los scripts (sin dependencias de Node). 162 pruebas superadas.
- Desplegado en la web de pruebas con el panel cerrado hasta activar Access (guía 03).
- Cloudflare Access activado por el propietario (plan Zero Trust Free; política «Cloudflare account»). Configurados dominio del equipo y AUD; el propietario ha entrado al panel. Sin sesión, la web de pruebas redirige al inicio de sesión.

## 01-12-2026 — Fase 16: automatizaciones + revisión frente al plan maestro
- Flujos programados en GitHub Actions: **Datos diarios** (indicadores respetando la frecuencia de cada organismo; vigilancia del BOE) y **Comprobaciones mensuales** (derogaciones en la API del BOE, enlaces, informe público `docs/estado-datos.md`).
- Migración 0011: alertas del BOE para revisión humana (nunca evalúan ni publican). Reglas comprobadas con sumarios reales del BOE (nombramientos de 2023).
- Secretos de GitHub `CLOUDFLARE_API_TOKEN` (solo D1:Edit) y `CLOUDFLARE_ACCOUNT_ID`; guía 02.
- Revisión frente al plan maestro; añadido lo que faltaba de fases ya completadas: catálogo de fuentes vigiladas sincronizado y actualizado por cada tarea; páginas públicas `/metodologia`, `/fuentes` y `/correcciones` (Módulos 1, 3 y 12); aviso «Corregido el…» en las fichas; migración 0012 (vistas públicas); documentos técnicos actualizados al estado real.
- Copias de seguridad: comprobado el punto de restauración de D1 (Time Travel).
- 147 pruebas superadas.

## 01-12-2026 — Metodologías de evaluación (lote 1, en revisión)
- Formato de metodología en `data/metodologias/<CÓDIGO>.vN.json`: periodo, fuentes, normas afectadas (identificadores del BOE verificados en su API), indicadores, pasos, fórmula y criterios obligatorios para los 8 estados.
- Versionado: una metodología aprobada no se modifica; la versión nueva sustituye a la anterior al aprobarse.
- Migración 0010: vista pública de metodologías vigentes y prohibición de metodologías de distinto tipo que su compromiso.
- La ficha pública de cada compromiso muestra «Cómo se evaluará» (pasos, normas con enlace al BOE, fuentes, criterios de cada estado y fecha de aprobación).
- 20 metodologías redactadas para el lote 1 y documento `docs/revision/metodologias.md`. 135 pruebas superadas.
- **Aprobadas por el propietario** (viviendas terminadas; IPC de la fórmula legal; «parcialmente cumplido» con el 50 % y con la mayoría de los años). Migración 0010 y nueva versión de la web en pruebas; las 20 fichas muestran «Cómo se evaluará».

## 30-11-2026 — Lote 1 de compromisos (en revisión)
- Descargados (con autorización, fuera del repositorio) los programas oficiales de PP (pp.es) y VOX (votasentidocomun.es); huellas SHA-256 y copias en Internet Archive registradas.
- Autoría comprobada por el contenido; el número impreso de cada página coincide con la página del PDF.
- 20 compromisos (9 PP, 9 VOX, 2 compartidos) con 22 citas verificadas palabra por palabra contra el PDF; la verificación detectó y corrigió una página errónea y una cita que continúa en la página siguiente.
- Importados "en revisión" solo en la base local; documento `docs/revision/compromisos.md` para el propietario.
- La CI valida también las fichas de `data/`.
- **Lote 1 aprobado por el propietario** y publicado en la web de pruebas: 20 compromisos (PP 11, VOX 11 contando los 2 compartidos), todos "No evaluable" hasta tener metodología aprobada.

## 30-11-2026 — Fases 7–8 (sistema de compromisos y evidencias)
- Fichas de compromiso y evidencia en `data/` (JSON validado con reglas de atribución, cita literal, página/minuto y huella).
- Paquete `packages/commitments`: validación, importación en revisión (nunca aprueba), aprobación con auditoría, huella SHA-256, comprobación de enlaces y búsqueda de copias archivadas.
- Migración 0009: página de la cita, evidencia aprobada para publicar, cambios en compromisos publicados solo con corrección pública.
- Páginas públicas `/compromisos` (filtros sin JavaScript) y `/compromisos/{CÓDIGO}`; enlace en el menú y recuento por partido en la portada.
- Pruebas de las consultas SQL de la web contra la base real (detectaron un fallo en el filtro por partido).
- 131 pruebas superadas; migración 0009 y nueva versión en la web de pruebas.

## 30-11-2026 — Fase 11: gráficas e históricos
- Páginas públicas `/indicadores` y `/indicadores/{id}`: último dato, gráfica, periodos, comparación entre organismos, ficha metodológica y tabla de datos.
- Gráfica SVG propia generada en el servidor (sin librerías), accesible, con versión móvil, recuadro de lectura por ratón, dedo o teclado y colores validados para daltonismo.
- Comparaciones EPA↔Eurostat e IPC↔IPCA guardadas en `indicator_relations`.
- Corregidos en pruebas: marcas del eje que dejaban un punto fuera, rótulos finales que se pisaban, recuadro que omitía la serie trimestral, gráfica ilegible en móvil.
- 110 pruebas superadas. Desplegado en la web de pruebas.

## 30-11-2026 — Fase 10 (motor de indicadores)
- Fichas metodológicas de los 6 indicadores (definición en lenguaje claro, metodología, limitaciones, enlaces oficiales comprobados) — `docs/fichas/indicadores.md`.
- Migración 0008: sin ficha aprobada no se capturan datos; cambiar una ficha aprobada anula su aprobación; el valor vigente sigue la cadena de revisiones.
- Paquete `packages/indicators`: sincronización de fichas, captura con detección de revisiones, aprobación con auditoría, alta de usuarios.
- Motor de evaluación determinista (`progressPct`, `linearReference`) sin IA.
- 101 pruebas superadas. Prueba real en D1 local: 422 observaciones, sin duplicados en la segunda captura.
- Fichas aprobadas por el propietario; en la base de pruebas: migración 0008, usuario propietario, 6 indicadores publicados y 422 observaciones oficiales (2018–2026).

## 30-11-2026 — Fase 9: conectores INE, Eurostat y BOE
- Nuevo paquete `packages/connectors`: conectores INE (Tempus3), Eurostat (JSON-stat 2.0) y BOE (sumario diario) con validación de formato, reintentos, huella SHA-256 e identificación honesta.
- Catálogo de 6 series oficiales verificadas en vivo (IPC, EPA, PIB, paro mensual, IPCA, deuda pública).
- Detectadas rupturas de serie: IPC del INE y IPCA de Eurostat cambian de clasificación/base en 2026.
- 22 pruebas nuevas con respuestas reales grabadas (total: 78) y prueba en vivo correcta.
- `erasableSyntaxOnly` activado para que el código TypeScript pueda ejecutarse directamente con Node.

## 30-11-2026 — Fase 4 (remota)
- Conexión de GitHub (`calculadoras-financieras`) y Cloudflare.
- Autor de los commits cambiado al correo privado de GitHub (historial reescrito antes de publicar).
- Repositorio público: https://github.com/calculadoras-financieras/auditagobierno — CI en verde.
- Bases D1 `auditagobierno-staging` y `auditagobierno-prod` (región WEUR) con las 7 migraciones.
- Web de pruebas desplegada: https://auditagobierno-staging.ag-web.workers.dev (noindex).
- Dependabot: espera de 14 días, agrupación de actualizaciones menores, se ignoran TypeScript 7 y @types/node mayores.

## 30-11-2026 — Fase 4 (parte local)
- Monorepo con npm workspaces: `apps/web`, `packages/core`, `packages/db`.
- `apps/web`: Astro 7 + adaptador Cloudflare 14, D1 enlazada como `DB`, página de inicio provisional con estados vacíos y API `/api/v1/estado`.
- `packages/core`: vocabulario de dominio y textos públicos de los estados; prueba que lo compara con las restricciones SQL.
- Pruebas migradas a Vitest: 56 superadas. Comprobación de tipos sin errores. Compilación correcta.
- Integración continua en GitHub Actions y Dependabot (se activarán al subir el repositorio).
- Guía para crear las cuentas de GitHub y Cloudflare (`docs/guias/01-cuentas-github-cloudflare.md`).

## 30-11-2026 — Fase 3: base de datos
- 7 migraciones SQL para Cloudflare D1 (`packages/db/migrations/`): contexto político, compromisos y evidencias, indicadores y evaluación, investigador y operación, reglas de integridad, vistas públicas y datos base.
- 46 disparadores hacen cumplir en la propia base de datos: aprobación humana obligatoria, atribución por partido, históricos inmutables, evidencias no sustituibles, evaluación solo con metodología aprobada.
- 44 pruebas automáticas superadas; migraciones comprobadas en D1 simulado con Wrangler.
- Metodología y arquitectura aprobadas por el propietario (ver `DECISIONS.md`).

## 30-11-2026 — Fase 0
- Auditoría del entorno de Windows y pruebas reales de acceso a fuentes oficiales.
- Documentación inicial del proyecto: requisitos, arquitectura, modelo de datos, metodología v0.1 (borrador), fuentes, automatizaciones, seguridad, despliegue, legal y plan de desarrollo.
- Archivos de gestión: `CLAUDE.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `DECISIONS.md`, `TODO.md`, `CHANGELOG.md`, `SOURCES.md`.
- Repositorio Git local inicializado con `.gitignore` que excluye secretos.
