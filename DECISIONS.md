# Registro de decisiones

Formato: ID · fecha · estado (Propuesta / Aprobada / Rechazada / Sustituida) · decisión · motivo · alternativas.

## Técnicas

| ID | Fecha | Estado | Decisión | Motivo | Alternativas descartadas |
|---|---|---|---|---|---|
| T-001 | 30-11-2026 | Aprobada | Astro + TypeScript para la web | HTML rápido con poco JS; adaptador oficial para Cloudflare | Next.js (más pesado en Cloudflare), SvelteKit (válido, menos editorial) |
| T-002 | 30-11-2026 | Aprobada | Cloudflare Workers con archivos estáticos (no Pages) | Vía recomendada actualmente por Cloudflare para proyectos nuevos; un único Worker para web, API y panel | Cloudflare Pages |
| T-003 | 30-11-2026 | Aprobada | Cloudflare D1 como base de datos con migraciones SQL | Gratis, integrado, SQLite | Supabase/Postgres (otro proveedor más), Turso |
| T-004 | 30-11-2026 | Aprobada | Tareas pesadas en GitHub Actions; ligeras en Cloudflare Cron | El plan gratuito de Workers limita a 10 ms de CPU por ejecución | Workers Paid desde el inicio (5 USD/mes) |
| T-005 | 30-11-2026 | Aprobada | Cloudflare Access para el panel privado | Sin almacenar contraseñas; gratis hasta 50 usuarios | Autenticación propia con contraseñas |
| T-006 | 30-11-2026 | Aprobada | Monorepo con npm workspaces | npm ya instalado; no añadir pnpm | pnpm, turborepo |
| T-007 | 30-11-2026 | Aprobada | IA desacoplada y apagada por defecto; extracción por reglas primero | Coste 0 y la web funciona sin IA | IA desde el principio |
| T-008 | 30-11-2026 | Aprobada | Observaciones estadísticas inmutables con `revision_of` | Trazabilidad de revisiones de los organismos | Sobrescribir valores |
| T-009 | 30-11-2026 | Aprobada | No eludir bloqueos de acceso (Congreso, Interior, Vox portada) | Respeto de condiciones de uso | Simular navegador |
| T-010 | 30-11-2026 | Aprobada | `origin` genérico + partidos en `commitment_parties` | Sirve para cualquier partido sin cambiar la estructura | Códigos fijos A (PP) / B (Vox) |
| T-011 | 30-11-2026 | Aprobada | Las reglas críticas se hacen cumplir en la base de datos (disparadores), no solo en la aplicación | Un fallo de la aplicación no puede publicar sin aprobación ni alterar históricos | Solo validación en código |
| T-012 | 30-11-2026 | Aprobada | Pruebas de base de datos con `node:test` + `node:sqlite` (sin dependencias) | Funciona ya; en la Fase 4 se integrarán en Vitest | Esperar a la Fase 4 |
| T-013 | 30-11-2026 | Aprobada | Dependencias con versión exacta, publicadas hace al menos 2 semanas (Astro 7.4.12, adaptador Cloudflare 14.4.8, Wrangler 4.162.0, Vitest 5.1.0, Zod 4.6.7) | Estabilidad y reproducibilidad | Últimas versiones del día |
| T-014 | 30-11-2026 | Aprobada | TypeScript 6.0.3 (no 7) | `@astrojs/check` solo admite TypeScript 5 o 6 | TypeScript 7 |
| T-015 | 30-11-2026 | Aprobada | Sesiones de Astro desactivadas (`session: false`) | Evita crear un almacén KV innecesario; el panel usará Cloudflare Access | Sesiones en KV |
| T-016 | 30-11-2026 | Aprobada | Imágenes sin procesar (`imageService: 'passthrough'`) | El servicio de imágenes de Cloudflare no es necesario | Cloudflare Images |
| T-017 | 30-11-2026 | Aprobada | Acciones de GitHub fijadas por huella (SHA) + Dependabot | Protección frente a cambios maliciosos en dependencias de terceros | Etiquetas de versión |
| T-018 | 30-11-2026 | Aprobada | Bindings de Cloudflare con `import { env } from 'cloudflare:workers'` | Método actual recomendado por Astro 6+ | `Astro.locals.runtime` (eliminado) |
| T-019 | 30-11-2026 | Aprobada | Bases D1 en la región Europa occidental (WEUR) | Datos y usuarios en España; menor latencia | Ubicación automática |
| T-020 | 30-11-2026 | Aprobada | Tres entornos en `apps/web/wrangler.jsonc`: local (sin entorno), `staging` (*.workers.dev) y `production` (sin desplegar) | Probar antes de publicar; producción sin datos ficticios | Un solo entorno |
| T-021 | 30-11-2026 | Aprobada | Autor de los commits: correo privado `noreply` de GitHub; historial local reescrito antes de publicar | Evitar exponer el correo personal en un repositorio público | Correo personal |
| T-022 | 30-11-2026 | Aprobada | Identificación de cliente sin la palabra "Bot" | El INE bloquea (403) los agentes con "Bot"; se mantiene la identificación honesta con nombre y URL del proyecto | Simular un navegador (descartado: no es honesto) |
| T-023 | 30-11-2026 | Aprobada | Pruebas de conectores con respuestas reales grabadas + prueba en vivo aparte | Pruebas automáticas sin depender de Internet; la prueba en vivo detecta cambios de API | Solo datos simulados |
| T-024 | 30-11-2026 | Aprobada | Los conectores no escriben en la base de datos hasta que cada indicador tenga ficha aprobada (Fase 10) | Regla "ninguna estadística sin ficha metodológica" | Capturar sin ficha |
| T-025 | 30-11-2026 | Aprobada | Los scripts acceden a D1 mediante Wrangler (sesión del ordenador o CLOUDFLARE_API_TOKEN en Actions) | Un único mecanismo para local, pruebas y producción, sin nuevas claves por ahora | API REST de D1 con token propio |
| T-026 | 30-11-2026 | Aprobada | Cambiar una ficha aprobada anula su aprobación (disparador) | Lo publicado siempre corresponde a una ficha revisada por una persona | Avisar sin anular |
| T-027 | 30-11-2026 | Aprobada | Valor vigente = último eslabón de la cadena de revisiones | Evita ambigüedad si dos capturas coinciden en el tiempo | Solo la hora de captura |
| T-028 | 30-11-2026 | Aprobada | IPC/IPCA sin enlace de series: se usan las series nuevas con histórico desde 2018 | El INE mantuvo las tasas anuales (comprobado en 2025) | Combinar serie antigua y nueva |
| T-029 | 30-11-2026 | Aprobada | Gráficas en SVG generado en el servidor, sin librería | Se ven sin JavaScript, cargan rápido, sin dependencias | Chart.js, Observable Plot |
| T-030 | 30-11-2026 | Aprobada | Colores de serie por organismo (azul/naranja de la paleta validada), nunca por partido | Neutralidad; accesibilidad comprobada con el validador | Colores de partido |
| T-031 | 30-11-2026 | Aprobada | Dos versiones de cada gráfica (ancha y estrecha) | Textos legibles en móvil sin desplazamiento horizontal | Escalar una sola versión |
| T-032 | 30-11-2026 | Aprobada | Si los rótulos finales chocan, se omiten | Guía de visualización: no apilar ni separar rótulos de su línea | Desplazar rótulos |
| T-033 | 30-11-2026 | Aprobada | Compromisos y evidencias como archivos JSON en `data/`, importados a la base de datos | Historial público en Git; funciona antes de tener panel | Solo base de datos |
| T-034 | 30-11-2026 | Aprobada | Un compromiso publicado solo cambia con corrección pública registrada (disparador) | Transparencia: no se ocultan errores | Edición libre con historial |
| T-035 | 30-11-2026 | Aprobada | Pruebas de las consultas SQL de la web con un adaptador D1 sobre SQLite | Detectar errores SQL antes del despliegue | Solo prueba manual |
| T-036 | 01-12-2026 | Aprobada | Metodologías como archivos versionados en `data/metodologias`; una aprobada no se edita, se crea versión nueva | Lo evaluado siempre corresponde a reglas fijadas antes y revisadas | Editar en sitio |
| T-037 | 01-12-2026 | Aprobada | Las derogaciones se comprueban con la API de legislación consolidada del BOE; el sistema solo propone el estado | Comprobación objetiva y automatizable sin publicar sin revisión | Revisión manual |
| T-038 | 01-12-2026 | Aprobada | Todas las tareas programadas en GitHub Actions (no en Cron de Workers) | Un solo mecanismo, sin límite de 10 ms de CPU, avisos por correo si fallan | Worker con Cron Triggers |
| T-039 | 01-12-2026 | Aprobada | Clave de Cloudflare con un único permiso (D1:Edit), creada a nivel de cuenta y guardada solo como secreto de GitHub | Mínimo privilegio; la clave nunca pasa por la conversación ni por el repositorio | Clave amplia o en archivo |
| T-040 | 01-12-2026 | Aprobada | La vigilancia del BOE y de derogaciones solo crea alertas (`boe_alerts`) con estado sugerido | Ninguna publicación ni evaluación sin revisión humana | Evaluar automáticamente |
| T-041 | 01-12-2026 | Aprobada | Informe mensual público `docs/estado-datos.md` guardado por la automatización | Transparencia y evita la desactivación de tareas por inactividad (60 días) | Commit vacío de mantenimiento |
| T-042 | 01-12-2026 | Aprobada | Panel protegido por Cloudflare Access y, además, verificación propia del token y del usuario en la base de datos | Defensa en profundidad; sin contraseñas propias | Usuario y contraseña propios |
| T-043 | 01-12-2026 | Aprobada | El panel aprueba, publica, rechaza, archiva y revisa; los textos se siguen preparando en `data/` (Git) | Un único origen del contenido con historial público; el panel no duplica la edición | Editar textos en el panel |
| T-044 | 01-12-2026 | Aprobada | En la web de pruebas (`workers.dev`) Access protege toda la dirección; en producción solo `/admin` con dominio propio | Cloudflare no permite proteger solo una ruta de `workers.dev` | Esperar al dominio |
| T-045 | 01-12-2026 | Aprobada | Política de Access «Cloudflare account» (solo miembros de la cuenta) con sesión de 24 h; dominio del equipo y AUD como variables no secretas del entorno de pruebas | Mínimo acceso; los datos aparecen en la propia página de inicio de sesión | Lista de correos con código |
| T-046 | 01-12-2026 | Aprobada (propietario) | Modo oscuro por defecto con opción de claro guardada en el navegador; títulos en serif (Georgia) y texto con la letra del sistema; diseño de paneles muy gráfico | Preferencia del propietario; sin fuentes externas por privacidad | Seguir la preferencia del sistema; propuestas B y C |
| T-047 | 01-12-2026 | Aprobada (propietario) | Dibujos de línea propios por área ahora; fotos con licencia libre más adelante, tema a tema y con aprobación | Sin problemas de derechos ni sesgo de una foto concreta | Fotos desde el principio |
| T-048 | 01-12-2026 | Aprobada | Colores de estado propios (no de partido), siempre con icono y texto; contraste comprobado en las pruebas | Accesibilidad: el color nunca va solo | Solo color |
| T-049 | 01-12-2026 | Aprobada (propietario) | Comparador: tres columnas (partido A, «de los dos», partido B) en orden alfabético; solo los compartidos confirmados se agrupan; sin puntuación entre partidos; responsabilidad electoral visible y la ejecutiva solo con el BOE | Evita comparaciones forzadas (riesgo de la Fase 12) y cumple RF-9.1 y RF-9.2 | Agrupar por similitud automática; ranking de partidos |
| T-050 | 01-12-2026 | Aprobada | En el panel, la tecla Intro no envía formularios de acción (primer botón desactivado y oculto); cada acción exige pulsar su botón | En una prueba local, Intro en el campo de nota aceptó un candidato por error | Confirmación en ventana emergente |
| T-051 | 01-12-2026 | Aprobada | Candidatos: revisión definitiva (no se reescribe) y sin borrado; cualquier usuario activo puede revisarlos porque aceptar no publica nada | Trazabilidad de lo detectado y de lo descartado | Permitir deshacer |
| T-052 | 01-12-2026 | Aprobada (propietario) | CSP con huellas generada por Astro + segunda política y cabeceras de seguridad en el middleware; scripts en línea propios en ficheros con huella calculada al compilar | Bloquea código inyectado y el uso de la web dentro de marcos ajenos sin romper nada (comprobado) | CSP con `unsafe-inline` para scripts |
| T-053 | 01-12-2026 | Aprobada (propietario) | Copia de seguridad externa diaria: exportación de D1, cifrada (AES-256) con una clave guardada como secreto de GitHub, como archivo privado de GitHub Actions | Gratis y sin activar servicios nuevos; cifrada porque los archivos de un repositorio público son accesibles a cualquiera con cuenta | Cloudflare R2 |
| T-054 | 01-12-2026 | Aprobada | Lector propio de .xls (BIFF8) en vez de una librería externa; validado celda a celda contra xlrd con los ficheros reales | Sin dependencias nuevas ni riesgos de la cadena de suministro (la librería habitual en npm está desactualizada y con avisos de seguridad) | SheetJS desde su CDN; Python + xlrd en las tareas automáticas |

## Metodológicas (requieren aprobación del propietario)

Aprobación general del propietario: 30-11-2026. Todas las decisiones abiertas se resolvieron el mismo día.


| ID | Fecha | Estado | Decisión |
|---|---|---|---|
| M-001 | 30-11-2026 | Aprobada | Definición de compromiso: atribuible + futuro comprometido + verificable (`docs/04-metodologia.md` §1) |
| M-002 | 30-11-2026 | Aprobada | 8 tipos de declaración; solo promesa explícita, condicionada y objetivo verificable generan compromiso |
| M-003 | 30-11-2026 | Aprobada | 8 estados de cumplimiento; estado inicial "Sin avances acreditados" o "No evaluable" |
| M-004 | 30-11-2026 | Aprobada | Porcentaje solo con fórmula válida y datos completos; nunca 0 % por falta de datos |
| M-005 | 30-11-2026 | Aprobada | Compromisos sin plazo se evalúan al final de la legislatura |
| M-006 | 30-11-2026 | Aprobada | Cargos territoriales incluidos, marcados, sin generar compromisos nacionales por sí solos |
| M-007 | 30-11-2026 | Aprobada | Fuente secundaria (prensa) no se publica sin aprobación expresa y etiqueta visible |
| M-008 | 30-11-2026 | Aprobada | Sin "probabilidad de cumplimiento" en el MVP; solo trayectoria lineal etiquetada |
| M-009 | 30-11-2026 | Aprobada | Licencia de los datos propios: CC BY 4.0 |
| M-010 | 30-11-2026 | Aprobada | Titularidad: el propietario como persona física al inicio; asociación sin ánimo de lucro más adelante |
| M-011 | 30-11-2026 | Aprobada | Repositorio de GitHub público (código y metodología auditables; las claves nunca están en el código) |
| M-012 | 30-11-2026 | Aprobada | Se mantiene el nombre "AuditaGobierno" con aviso visible "Iniciativa independiente y no gubernamental" en cabecera y pie |
| M-013 | 30-11-2026 | Aprobada | Lote 1 de compromisos aprobado; eliminar el calendario de cierre nuclear se registra como compromiso compartido PP–VOX (el plazo de 100 días se evalúa solo al PP) |
| M-014 | 30-11-2026 | Aprobada | Las medidas de un programa electoral cuentan como compromiso aunque estén redactadas como enunciado ("Derogación de…"); las ambiguas ("superación de…") no se registran |
| M-015 | 01-12-2026 | Aprobada | Metodologías v1 del lote 1: viviendas = terminadas (iniciadas como contexto); pensiones comparadas con la inflación de la fórmula legal (en su defecto, media dic–nov); «parcialmente cumplido» = ≥ 50 % (viviendas) y mayoría de años (pensiones); la evaluación empieza con la toma de posesión publicada en el BOE |
| M-016 | 01-12-2026 | Aprobada (cifras del estudio 3587, relación y texto de metodología, 01-12-2026) | La portada destaca los temas que más preocupan según el barómetro mensual del CIS (último aprobado). Relación propuesta: vivienda → Vivienda; problemas económicos → Economía y Fiscalidad; calidad del empleo → Empleo; inmigración → Inmigración. Cada barómetro necesita aprobación humana antes de publicarse |
| M-017 | 01-12-2026 | Aprobada (propietario, incluidas las cifras v2 y el desglose por edad) | Sustituye a M-016: la portada muestra **todas** las áreas con compromisos, ordenadas por la lista completa del barómetro del CIS, con dos cifras (problema de España, pregunta 6R; le afecta personalmente, 7R) y el desglose por edad de la 7R, en una escala común. Una sola categoría del CIS por área, sin sumas: Fiscalidad → «La subida de los impuestos»; Justicia, Servicios sociales y Familia, sin equivalente. La macroencuesta preelectoral (estudio 3584) no pregunta por problemas y no se usa |
| M-018 | 01-12-2026 | Aprobada (propietario) | Fase 13: el buscador automático de compromisos empieza solo con reglas, sin inteligencia artificial y sin coste; todo lo que encuentre es un candidato que revisa una persona |
| M-019 | 01-12-2026 | Aprobada (propietario) | Texto legal precisado: la web no publica estimaciones ni intención de voto ni pide el voto; sí muestra datos del barómetro del CIS sobre problemas, con fuente y fecha. Revisión profesional antes de la Fase 18 |
| M-020 | 01-12-2026 | Aprobada (propietario) | Una medida no se registra dos veces: si una promesa se repite (en otra página, documento o acto), se añaden varias declaraciones al mismo compromiso. Nunca se agrupan declaraciones de partidos distintos (cada uno mantiene su registro) |
| M-021 | 01-12-2026 | Aprobada (propietario) | Dominio propio: más adelante (se sigue en la web de pruebas; todo preparado para cambiarlo rápido) |
| M-022 | 01-12-2026 | Aprobada (propietario) | Aviso legal: el propietario aparecerá con su nombre y un correo de contacto público (se recomienda uno exclusivo de la web); los facilitará cuando se vaya a publicar la web abierta. Hasta entonces, huecos visibles |
| M-023 | 01-12-2026 | Aprobada (propietario) | Buzón ciudadano con correo OPCIONAL (solo para responder), borrado del correo y de la huella de la conexión a los 180 días, protección antispam Cloudflare Turnstile (gratuita) y límite de envíos; todo se revisa en el panel y nada se publica automáticamente |
| M-024 | 01-12-2026 | Aprobada (propietario) | Estadísticas de visitas con Cloudflare Web Analytics, sin cookies ni seguimiento de personas |
| M-025 | 01-12-2026 | Aprobada (propietario) | Revisión de las frases candidatas: Claude preselecciona las promesas claras y prepara sus fichas completas en lotes por área; el propietario las publica con «Publicar lote» tras revisarlas por encima. Las dudosas quedan aparte con su motivo. Se mantiene la regla 3: la aprobación siempre la registra una persona y nunca se registra a nombre del propietario lo que no ha visto |
| M-026 | 01-12-2026 | Aprobada (propietario) | Las frases vagas («solucionaremos el problema de la vivienda») no son compromisos (regla 6): se muestran como «otras declaraciones relacionadas» junto a la medida concreta del mismo tema y partido, sin contar como la promesa ni evaluarse |
| M-027 | 01-12-2026 | Aprobada (propietario) | Criterio para las dudosas: si la frase es abstracta, se busca la medida concreta (en la misma medida del programa, aunque el buscador no la detectara) y la abstracta queda como contexto; si es concreta, se registra con un título claro y comprensible, no con el fragmento del texto. Las citas se recortan para quitar restos de títulos o números de página, siempre como parte literal del programa |
| M-028 | 01-12-2026 | Aprobada (propietario: «no quiero lo de los lotes preparados. publícalo todo directamente. ya publicado lo revisaré») | Sustituye en parte a M-025: las fichas preparadas por el asistente se publican directamente por instrucción expresa del propietario, que las revisa después. La aprobación se registra a su nombre con una nota que dice que la hizo el asistente por su instrucción; cada ficha queda marcada como «publicación delegada» (migración 0019) y la web muestra «pendiente de revisión» hasta que una persona la marca como revisada. Las evaluaciones de cumplimiento siguen exigiendo aprobación humana previa |
| M-029 | 02-12-2026 | Aprobada (propietario) | Criterio para las estadísticas del estado del país: datos que cambien de forma notable en poco tiempo, que el Gobierno pueda mover y que preocupen a la gente; no indicadores de largo plazo. Se desactivan (no se borran) «hijos por mujer», «gasto en I+D», «jóvenes con estudios superiores» y «gasto sanitario (% del PIB)». Se añaden precios mensuales de alimentos, alquiler, electricidad y carburantes, inflación subyacente y subida de los salarios |
| M-030 | 02-12-2026 | Aprobada (propietario) | Principio de toda la web: mostrar la diferencia entre un Gobierno y otro y cómo cambia el país, con énfasis especial en las promesas electorales. Todo lo que se publique debe servir para ver el progreso en lo que afecta a la ciudadanía (paro, empleo, inflación, precios, salarios, impuestos, educación, sanidad, listas de espera, digitalización, construcción, vivienda, industrialización…). Todo lo medible se mide, priorizando lo que más preocupa (orden del CIS) |
