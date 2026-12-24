# 16 · Plan de lanzamiento a coste cero

> Propuesta de Claude del 02-12-2026, **pendiente de aprobación del propietario**. Cuando se apruebe, cada acción del
> propietario se convertirá en una tarea del panel con instrucciones paso a paso, y lo técnico lo hará Claude con su autorización.
> Coste: **0 €**. El único gasto del proyecto sigue siendo el dominio (ya previsto en la guía 08, aparte de este plan).
> No se paga publicidad de ningún tipo: por coste y por neutralidad (una web que audita a un Gobierno no debe promocionarse con anuncios).
> **Marca, biografías, nota de prensa, correos, plantillas de publicaciones, respuestas tipo, calendario de 100 días e ideas:**
> `docs/17-marca-y-comunicacion.md`. El propietario tiene poco tiempo para redes: el plan está pensado para **20–30 minutos a la
> semana** (§ 4 de ese documento).

## 1. Objetivo y mensaje

**Objetivo:** que periodistas, verificadores, estudiantes, investigadores y ciudadanos interesados conozcan la web y la usen
como referencia neutral para saber qué prometieron PP y Vox, qué se ha hecho y qué dicen los datos oficiales.

**Mensaje central (una frase):** «Todas las promesas del Gobierno, con su cita literal, su plazo y los datos oficiales para
comprobarlas. Sin opiniones: con fuentes.»

**Tres ideas que se repiten siempre:**
1. *Promesas. Datos. Resultados.*: cada promesa con cita literal y página del programa; cada dato con su organismo y fecha.
2. *Cualquiera puede comprobarlo*: método público, datos abiertos (CC BY 4.0), historial de correcciones visible.
3. *Independiente*: sin partidos, sin financiación política, sin publicidad, sin carácter oficial.

**Reglas de comunicación (siempre):**
- Lenguaje neutral, sin adjetivos valorativos («escandaloso», «histórico»…). Los hechos, con su fuente y su enlace.
- PP y Vox con el mismo trato: nunca se atribuye a uno lo que dijo el otro.
- Nunca se atribuye un resultado al Gobierno sin advertir que correlación no es causalidad.
- Nada se publica en redes sin que lo apruebe una persona (regla 3). Claude prepara los borradores; el propietario los aprueba y publica.
- No se entra en discusiones. Ante una crítica, se responde una vez con la fuente y el método; si hay un error, se corrige y se dice.

## 2. Cuándo lanzar: dos tiempos

| Momento | Qué pasa | Por qué |
|---|---|---|
| **Apertura discreta** (cuando estén listas las tareas de la guía 08) | La web se abre al público sin anunciarla; solo la conocen las personas de la prueba previa (§ 4) | Permite corregir fallos con poca gente mirando |
| **Lanzamiento** (día D): el día de la **toma de posesión** del Gobierno, o el siguiente | Nota de prensa, redes, contactos | Es la noticia del día y la web tiene su mejor gancho: «hoy empieza a contar el reloj de las promesas» |

Si la toma de posesión cayera en una fecha mala (festivos de Navidad), el lanzamiento puede pasar al primer día laborable
siguiente o a la **primera reunión del Consejo de Ministros**, sin perder el gancho.
Después, los **momentos clave** para volver a comunicar: primer Consejo de Ministros, **100 días**, primeros Presupuestos,
6 meses, 1 año y cada vez que una promesa cambie de estado con su prueba oficial.

## 3. Preparación técnica (Claude, antes de la apertura; todo gratuito)

| # | Qué | Por qué | Importancia |
|---|---|---|---|
| T1 | **Caché de las páginas públicas** (unos minutos) | Medido en la web de pruebas el 02-12-2026: algunas consultas de las páginas de estadísticas leen entre 8.000 y 14.000 filas cada vez, y el plan gratuito de Cloudflare permite 5 millones de filas leídas al día. Con unos pocos cientos de visitas a esas páginas se agotaría y la web dejaría de mostrar datos hasta el día siguiente. Con la caché, una página se calcula una vez cada pocos minutos aunque la vean miles de personas. Además, el diseño ya lo preveía (docs/02-arquitectura.md § 7) y no está hecho | **Imprescindible** |
| T2 | Prueba de carga con la caché y vigilancia del consumo diario en el panel › Estado del sistema | Saber cuánto aguanta antes del día D (el límite gratuito también es de 100.000 peticiones al día) | Imprescindible |
| T3 | **Icono de la web** (hoy `/favicon.ico` da «no encontrado») | Aparece en pestañas, buscadores y enlaces compartidos | Alta |
| T4 | **Vista previa al compartir** (Open Graph): título, descripción e imagen de cada página | Hoy, al compartir un enlace en WhatsApp, X o LinkedIn sale sin imagen ni resumen. Las redes no aceptan SVG: hará falta una imagen PNG general hecha una vez (y, más adelante, una por área) | Alta |
| T5 | Botones de compartir sin rastreadores (enlaces simples, sin scripts de terceros) | Facilita difundir una ficha concreta sin romper la privacidad ni la CSP | Media |
| T6 | **Fuente RSS de novedades** (promesas que cambian de estado, correcciones, estadísticas nuevas) | Los periodistas y verificadores siguen webs así; no recoge ningún dato personal | Alta |
| T7 | **Página de prensa** (`/prensa`): qué es, cifras, cómo citar, contacto, imágenes y nota de prensa | Lo primero que busca un periodista | Alta |
| T8 | **«Quiénes somos y cómo nos financiamos»** | Da credibilidad; el contenido lo aporta el propietario (Claude no puede inventarlo) | Alta |
| T9 | **Preguntas frecuentes** y «Cómo leer una ficha» | Evita malentendidos («¿por qué todo está en No evaluable?») | Alta |
| T10 | Estadística de visitas sin cookies (Cloudflare Web Analytics, decisión M-024), actualizando antes la página de privacidad y la CSP | Medir el lanzamiento sin rastrear a nadie | Media |
| T11 | Plan de vuelta atrás probado (volver a la versión anterior en un minuto) | Por si algo falla el día D | Imprescindible |
| T12 | Panel › «Publicaciones sugeridas»: textos listos para copiar en redes, ya revisados | Ahorra tiempo al propietario cada semana | Media (puede esperar) |

**Hecho en local el 02-12-2026 (pendiente de publicar en pruebas con autorización):** T1 (caché de 5 minutos de las páginas
públicas; solo actúa con el dominio propio, porque en `workers.dev` Cloudflare no guarda caché), T3 (icono), T4 (vista previa
al compartir con una imagen general), T6 (`/novedades.xml`), T7 (`/prensa`) y T9 (`/preguntas-frecuentes`; «quién está detrás»
muestra un hueco hasta que el propietario aporte sus datos, que es T8). **Pendiente:** T2, T5, T8, T10, T11 y T12.

## 4. Preparación del propietario (con tareas del panel cuando se apruebe el plan)

| # | Qué | Tiempo aproximado |
|---|---|---|
| P1 | **Reservar el nombre en redes** cuanto antes (el mismo en todas): X, Bluesky, Instagram, LinkedIn (página), canal de WhatsApp y canal de Telegram, con la foto, la cabecera y la biografía del doc. 17. Aunque solo se usen dos (X y WhatsApp), evita que otra persona se haga pasar por la web. Con verificación en dos pasos en cada una | 1 hora, una vez |
| P2 | **Correo de contacto con el dominio** (por ejemplo, contacto@…) reenviado gratis a su correo con Cloudflare Email Routing | 15 minutos |
| P3 | **Alta en Google Search Console y Bing Webmaster Tools** (gratis; Claude le guía para verificar el dominio en Cloudflare) | 20 minutos |
| P4 | **Prueba previa** con 10–20 personas de perfiles e ideologías distintas (alguien de periodismo, de universidad, de verificación, y personas sin conocimientos técnicos) durante una o dos semanas. Comentarios por el buzón | 2 horas en total |
| P5 | **Segunda persona revisora** (ideal: de otra sensibilidad política) con rol de «revisor» en el panel | Variable |
| P6 | **Lista de contactos de prensa** (§ 5), con direcciones públicas de redacción o formularios de contacto de cada medio | 2 horas |
| P7 | Aprobar la **nota de prensa** y los textos de redes que redacte Claude | 1 hora |
| P8 | Activar una **alerta gratuita de Google** con «Revisando Promesas» para enterarse de cada mención | 5 minutos |

## 5. A quién contárselo (sin pagar nada)

**Agencias** (una nota llega a cientos de medios): Europa Press, EFE, Servimedia.

**Medios de todas las líneas editoriales**, por igual y el mismo día (por neutralidad, sin exclusivas a un medio de una sola
línea): secciones de política y equipos de datos de diarios nacionales, radios y televisiones públicas y privadas, y medios
digitales de distintas sensibilidades. La lista concreta la elabora el propietario (P6), y Claude comprueba que está equilibrada.

**Verificadores y organizaciones de transparencia** (posibles usuarios y aliados; comprobar antes sus vías de contacto):
Maldita.es, Newtral, EFE Verifica, RTVE Verifica, Fundación Ciudadana Civio, Fundación Hay Derecho, Transparencia
Internacional España y Access Info Europe. Se les ofrecen los datos abiertos para su trabajo (licencia CC BY 4.0).

**Universidades**: departamentos de Ciencia Política, Sociología y Periodismo, y másteres de periodismo de datos (la web y sus
datos sirven para clases y trabajos de fin de grado).

**Comunidades**: Menéame y foros de política y de datos abiertos (una sola publicación, sin insistir); el repositorio de
GitHub, con una buena descripción y etiquetas; el catálogo de aplicaciones que reutilizan datos públicos de datos.gob.es
(comprobar si admite iniciativas privadas).

**Lo que no se hace:** anuncios pagados, compra de seguidores, mensajes masivos no solicitados, pedir a un partido que la
difunda, ni crear la página de Wikipedia de la propia web (conflicto de interés; si es relevante, la creará otra persona).

## 6. Día D, hora a hora

| Hora | Quién | Qué |
|---|---|---|
| D-7 | Claude + propietario | Comprobación final (`preflight-production`, `check-site`, prueba de carga). Nota de prensa aprobada. Publicaciones programadas preparadas |
| D-2 | Propietario | Nota a agencias y medios **con embargo** hasta el día D a las 9:00 (pueden preparar la noticia y no publicarla antes) |
| D, 8:00 | Claude | Última comprobación de la web, de la caché y del consumo; panel › Estado del sistema en verde |
| D, 9:00 | Propietario | Fin del embargo. Publicación fija en todas las redes (mensaje central + enlace + imagen). Aviso a verificadores, organizaciones y universidades |
| D, 9:00–14:00 | Propietario | Atender a periodistas (respuestas preparadas en la página de prensa). No discutir en redes |
| D, cada 2 horas | Claude | Vigilar errores, tiempos y consumo del plan gratuito; si algo falla, volver a la versión anterior (T11) y avisar |
| D, 18:00 | Propietario | Segunda publicación: una promesa concreta con su ficha (ejemplo práctico de uso) |
| D+1 | Claude | Informe del día: visitas, menciones, mensajes del buzón, fallos detectados y su arreglo |

## 7. Después del lanzamiento: ritmo sostenible (20–30 minutos a la semana en redes, más el buzón)

Canales activos: **X y un canal de WhatsApp** con el mismo texto (doc. 17, § 4); el resto de redes, solo reservadas.
El canal RSS, la página de prensa y la vista previa al compartir trabajan solos.

| Frecuencia | Contenido | Quién |
|---|---|---|
| Cada semana (lunes) | **«La semana de las promesas»**: qué cambió (normas del BOE que afectan a una promesa, evaluaciones aprobadas, correcciones) | Claude redacta; el propietario aprueba y publica |
| Cuando salga un dato clave (IPC, paro, EPA…) | «Qué dice el dato», con fuente, fecha y la advertencia de causalidad | Claude redacta; el propietario aprueba |
| Cada mes | **Estado de las promesas** (recuento por estado y partido) y el barómetro del CIS | Claude redacta |
| Hitos (100 días, Presupuestos, 6 meses, 1 año) | Informe especial + nota de prensa | Claude redacta; el propietario aprueba y envía |
| Siempre | Responder a mensajes del buzón y a peticiones de rectificación | Propietario (con borradores de Claude) |

Formatos que mejor funcionan sin coste: una imagen con una cifra y su fuente; un hilo corto «prometieron / se ha hecho / lo
dicen los datos»; el enlace a la ficha. Vídeo (Instagram, TikTok, YouTube): solo más adelante, si hay tiempo o voluntarios.

## 8. Cómo medirlo (gratis y sin rastrear a nadie)

| Medida | Herramienta |
|---|---|
| Visitas y páginas más vistas | Cloudflare Web Analytics (sin cookies, M-024) |
| Búsquedas con las que llegan | Google Search Console y Bing Webmaster Tools |
| Menciones en medios y webs | Alerta de Google «Revisando Promesas» |
| Descargas de datos abiertos | Visitas a `/datos/…` en la analítica |
| Seguidores y difusión | Estadísticas propias de cada red |
| Participación | Mensajes del buzón y peticiones de rectificación |

Revisión a los 7, 30 y 90 días: qué funcionó, qué no, y qué se deja de hacer para no sobrecargar al propietario.
Sin objetivos numéricos inventados: se fijarán con los datos reales del primer mes.

## 9. Riesgos y qué hacer

| Riesgo | Prevención | Si ocurre |
|---|---|---|
| Se agota el plan gratuito por muchas visitas | T1 (caché) y T2 (prueba de carga) | La web muestra errores hasta la medianoche UTC. Opción de pago (≈5 USD/mes, Workers Paid) **solo con autorización** del propietario |
| Acusación de sesgo (de cualquier lado) | Método público, citas literales, mismo trato a PP y Vox | Responder una vez con la fuente y el método; si hay error, corrección pública en el historial |
| Petición de rectificación de un partido o cargo | Canal claro (buzón, correo) y página de correcciones | Revisar con la fuente, contestar en pocos días y dejar constancia; si hay amenaza legal, consultar a un abogado antes de responder |
| Acoso o insultos en redes | No entrar en discusiones; silenciar y bloquear | Guardar capturas si hay amenazas y denunciarlas |
| Cuentas que se hacen pasar por la web | P1 (reservar los nombres) | Denunciar la suplantación en la red social |
| Un error en un dato publicado | Revisión humana y comprobaciones automáticas | Corregir, dejarlo en el historial y decirlo en redes: corregir bien da credibilidad |
| Saturación del propietario | Solo dos canales activos y 20–30 minutos semanales; Claude prepara los textos | Reducir a un solo canal y a la rutina de los lunes antes que bajar la calidad |
| Periodo electoral | La web no publica sondeos ni intención de voto | Respetar los cinco días anteriores a una votación (art. 69.7 LOREG) |

## 10. Presupuesto

| Concepto | Coste |
|---|---|
| Web, base de datos, caché, analítica, correo de reenvío, protección | 0 € (planes gratuitos de Cloudflare) |
| Redes sociales, canales de WhatsApp y Telegram | 0 € |
| Search Console, Bing Webmaster, alertas de Google | 0 € |
| Nota de prensa y contactos | 0 € (envío directo, sin servicios de distribución de pago) |
| Diseño de imágenes | 0 € (las genera la propia web o Claude con código) |
| **Total del plan** | **0 €** (el dominio ya está previsto aparte en la guía 08) |

## 11. Orden de trabajo propuesto

1. El propietario aprueba (o cambia) este plan.
2. Claude convierte las acciones del propietario en tareas del panel y empieza por T1–T3 y T11 (lo imprescindible), con autorización para publicarlo en pruebas.
3. El propietario reserva los nombres en redes (P1): es urgente porque es gratis y protege la marca.
4. En paralelo a la guía 08 (dominio, titular, revisión legal), se preparan T4–T10. Los textos (nota de prensa, biografías, correos, plantillas) ya están en el doc. 17.
5. Apertura discreta y prueba previa (P4).
6. Lanzamiento el día de la toma de posesión.
