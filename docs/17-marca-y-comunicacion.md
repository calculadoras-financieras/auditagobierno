# 17 · Marca y kit de comunicación

> Complemento del plan de lanzamiento (`docs/16-plan-lanzamiento.md`). Propuesta de Claude del 02-12-2026, **pendiente de
> aprobación del propietario**. Todo lo que aparece entre corchetes (`[dominio]`, `[cifra]`, `[fecha]`…) es un hueco que se
> rellena con el dato real en el momento de usarlo: **nunca se inventa**. Las cifras se copian de la página `/prensa` de la
> web, que las lee de la base de datos al abrirla.

## 1. La marca en una página

| Pieza | Texto |
|---|---|
| Nombre | **Revisando Promesas** (dos palabras, R y P mayúsculas; decisión M-038, 24-12-2026). Todo junto, solo en direcciones y usuarios. Nunca «RP» a solas ni «Revisando lo Prometido» (se confunde con loprometido.es, otra web) |
| Usuario en redes | **@revisapromesas** en todas (X admite 15 letras como máximo). Guía 09 |
| Lema | **Promesas. Datos. Resultados.** |
| Frase central | Todas las promesas del Gobierno, con su cita literal, su plazo y los datos oficiales para comprobarlas. Sin opiniones: con fuentes. |
| Descripción corta | Auditoría independiente de las promesas del Gobierno de España: cita literal, plazo y datos oficiales. Sin partidos ni publicidad. |
| Qué es | Una iniciativa ciudadana independiente, no oficial y sin afiliación a ningún partido |
| Qué no es | Un organismo público, un medio de opinión, un partido, una encuesta ni un servicio de verificación de declaraciones |

**Personalidad:** sobria, precisa, tranquila y útil. Habla como un buen documento técnico explicado a un vecino: frases
cortas, datos con su fuente y ningún adjetivo que juzgue.

**Palabras que sí:** promesa, compromiso, cita literal, plazo, fuente, organismo, dato oficial, fecha del dato, metodología,
comprobar, corrección, pendiente de revisión, no evaluable.

**Palabras que no:** escándalo, mentira, traición, histórico, vergüenza, «zasca», «os lo dijimos», «por fin», «como era de
esperar», ni ningún emoji de enfado o burla. Tampoco «oficial», «auditoría pública» ni nada que sugiera un organismo.

**Fórmulas fijas:**
- Para una promesa: «Prometido: … (programa de [partido], p. [n]). Plazo: … Estado: … Fuente: [enlace a la ficha]».
- Para un dato: «[Dato] según [organismo], [periodo del dato]. Fuente: [enlace]».
- Siempre que un dato mejore o empeore: «Que un dato cambie no demuestra por sí solo que sea por la acción del Gobierno».

## 2. Logotipo e icono

**El icono** es una lupa (auditar) con tres barras dentro (datos). Es deliberadamente neutral: no lleva marca de
«cumplido», ni colores de estado, ni nada que recuerde a un partido o a una institución.

**El logotipo** es el icono seguido de «Audita» en blanco roto y «Gobierno» en gris pizarra, en letra Georgia negrita.

| Archivo (en `apps/web/public/`) | Para qué |
|---|---|
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-512.png` | Pestaña del navegador, accesos directos del móvil |
| `og.png` (1200 × 630) | Imagen que sale al compartir un enlace de la web |
| `prensa/logo.svg` | Logotipo en vector: para imprenta y para periodistas |
| `prensa/logo-fondo-oscuro.png`, `prensa/logo-fondo-claro.png`, `prensa/logo-transparente.png` | Logotipo para documentos, presentaciones y medios |
| `prensa/icono-1024.png` | Icono grande |
| `prensa/avatar-redes-400.png` | **Foto de perfil** de todas las redes |
| `prensa/cabecera-redes-1500x500.png` | **Imagen de cabecera** de X, Bluesky y LinkedIn |
| `prensa/imagen-compartir-1200x630.png` | Imagen para la publicación de lanzamiento y para artículos |

Todas se generan con un programa (`python -I scripts/brand/generar-marca.py`), de modo que cualquier cambio de color o de
forma se hace una vez y se regeneran todas iguales. Los periodistas las descargan desde la página `/prensa`.

**Uso correcto:** sobre fondo oscuro (`#111316`) o claro (`#f4f3ef`), con un margen libre alrededor de al menos la altura de
la letra «A», y nunca más pequeño de 24 píxeles de alto (el icono solo, 16 píxeles).

**Usos incorrectos:** deformarlo, girarlo, cambiar sus colores, ponerle sombras o degradados, colocarlo sobre una foto
recargada, combinarlo con logotipos o colores de partidos o instituciones, o usarlo de forma que sugiera que la web apoya a
una persona, un partido o un producto.

## 3. Colores y letra

| Uso | Modo oscuro (por defecto) | Modo claro |
|---|---|---|
| Fondo | `#111316` | `#f4f3ef` |
| Paneles | `#1a1d21` | `#ffffff` |
| Texto | `#ecebe6` | `#1d1d1b` |
| Texto secundario | `#aeb0b3` | `#55544e` |
| Acento (gris pizarra) | `#a9bfd4` | `#34495e` |

- **Sin colores de partido como identidad** (ni azul PP, ni verde Vox, ni rojo, ni morado…): el acento es gris pizarra a
  propósito. Los colores de estado (cumplido, incumplido…) solo se usan dentro de las fichas, siempre con icono y nombre.
- **Letra:** Georgia para títulos y cifras; la letra del sistema para el texto. Sin fuentes externas (privacidad).
- Detalle completo y contrastes comprobados: `docs/14-identidad-visual.md` y `apps/web/src/styles/theme.css`.

## 4. Redes con poco tiempo: la estrategia mínima

El propietario no tiene tiempo para mantener todas las redes, y no hace falta. La propuesta, de menos a más:

| Nivel | Qué | Tiempo |
|---|---|---|
| **0 · Una sola vez** | **Reservar el nombre** en X, Bluesky, Instagram, LinkedIn (página), canal de WhatsApp y canal de Telegram, con la foto de perfil, la cabecera y la biografía de § 5 y **verificación en dos pasos**. En las que no se vayan a usar, dejar fijada una publicación: «Seguimos la actividad en [red activa] y en [dominio]». Así nadie puede hacerse pasar por la web | 1 hora, una vez |
| **1 · Mínimo recomendado** | Dos canales activos: **X** (donde suelen informarse periodistas y verificadores de política) y un **canal de WhatsApp** (llega a cualquier persona sin que tenga que usar redes). El mismo texto en los dos, copiado y pegado | **20–30 minutos a la semana** |
| 2 · Si hay algo más de tiempo | Añadir **Bluesky** (mismo texto) y una **página de LinkedIn** (una publicación al mes con el resumen mensual, útil para universidades y empresas) | +15 minutos a la semana |
| 3 · Solo con voluntarios | Instagram, TikTok o vídeo. No se propone mientras el propietario esté solo | — |

La elección de X y WhatsApp es una recomendación de Claude, no un dato medido; se revisará a los 30 días con las
estadísticas reales de cada red.

**Lo que trabaja solo (sin tiempo del propietario):**
- El **canal de novedades (RSS)** de la web (`/novedades.xml`) publica sin intervención cada evaluación aprobada, corrección,
  estadística nueva e hito de la legislatura. Periodistas y verificadores pueden seguirlo con cualquier lector de RSS.
- La **vista previa al compartir**: cualquier enlace a la web sale con título, resumen e imagen en todas las redes.
- La **página de prensa** con las cifras siempre al día.

**La rutina semanal (lunes, unos 20 minutos):**
1. Claude prepara «La semana de las promesas» (plantilla 5 de § 8) con lo ocurrido, sus enlaces y sus fuentes. Hasta que exista
   el apartado del panel «Publicaciones sugeridas» (T12 del plan), lo entrega en el chat.
2. El propietario lo lee, cambia lo que quiera y lo pega en X y en el canal de WhatsApp.
3. Si alguien responde con una pregunta o una crítica razonable, se contesta una vez con el enlace (§ 9). Si no, nada más.

**Programar publicaciones** (por ejemplo, la del día D a las 9:00) se puede hacer gratis desde la propia X en el ordenador
(«Programar» en la ventana de escribir). Antes de usar cualquier herramienta externa de programación, consultarlo: no se
contrata ningún servicio sin autorización.

## 5. Biografías listas para copiar

Se sustituye `[dominio]` por la dirección definitiva de la web cuando exista (guía 08). Los límites de longitud de cada red
pueden cambiar; si alguna no cabe, usar la versión de X.

**X (hasta 160 caracteres):**
> Promesas. Datos. Resultados. Las promesas del Gobierno con su cita literal, su plazo y los datos oficiales. Independiente y no oficial.

**Bluesky e Instagram (hasta 150 caracteres):**
> Promesas del Gobierno con cita literal, plazo y datos oficiales para comprobarlas. Iniciativa independiente, no oficial y sin partidos.

**Canal de WhatsApp y de Telegram:**
> Revisando Promesas: las promesas del Gobierno de España con su cita literal, su plazo y los datos oficiales para comprobar si se
> cumplen. Un resumen a la semana, sin opiniones y con fuentes. Iniciativa independiente: no es una web oficial ni está
> vinculada a ningún partido. Web: [dominio]

**LinkedIn (página):**
> Revisando Promesas es una iniciativa ciudadana independiente que reúne las promesas de los partidos del Gobierno de España, con
> su cita literal, la página del programa y su plazo, y las compara con los datos oficiales del INE, Eurostat, la Seguridad
> Social y otros organismos. El método es público, los datos se pueden descargar con licencia CC BY 4.0 y cada corrección
> queda a la vista. No tiene carácter oficial, no está vinculada a ningún partido y no tiene publicidad.

**GitHub (descripción del repositorio, si se hace público):**
> Web independiente que audita las promesas del Gobierno de España con datos oficiales. Astro + Cloudflare.

**Firma de correo:**
> [Nombre] · Revisando Promesas · [dominio]
> Promesas. Datos. Resultados. Iniciativa independiente, no oficial.

## 6. Nota de prensa (borrador)

Se envía el día D-2 con embargo y se publica en `/prensa` el día D. Las cifras se copian de `/prensa` ese mismo día.

> **NOTA DE PRENSA · Embargada hasta el [fecha del día D] a las 9:00**
>
> **Nace Revisando Promesas, una web independiente que sigue las promesas del nuevo Gobierno con su cita literal y los datos
> oficiales**
>
> *La web reúne [cifra] compromisos de los programas electorales de [partidos], cada uno con la frase exacta, la página del
> programa y su plazo, y los compara con [cifra] estadísticas oficiales. Desde hoy, día de la toma de posesión, empieza a
> contar el tiempo de cada promesa.*
>
> [Ciudad], [fecha]. Revisando Promesas ([dominio]) abre hoy al público con un objetivo: que cualquier persona pueda comprobar,
> con fuentes, qué prometieron los partidos del Gobierno, qué se ha hecho y qué dicen los datos oficiales.
>
> Cada promesa tiene su ficha con la cita literal, el enlace al documento original y una copia archivada, la página exacta,
> el plazo y el método con el que se evaluará. Las promesas de cada partido se registran por separado. Las estadísticas
> proceden de organismos oficiales (INE, Eurostat, Seguridad Social, SEPE, ministerios y CIS, entre otros) y se muestran con
> su organismo, su fecha y su histórico.
>
> Hoy todas las promesas aparecen como «No evaluable»: la evaluación empieza con la toma de posesión y ninguna promesa puede
> cumplirse o incumplirse antes. A partir de ahora, cada cambio de estado se publicará con su prueba oficial y quedará
> registrado; las correcciones se muestran en un historial público, sin borrar lo anterior.
>
> «[Cita breve del responsable, escrita por el propietario]», explica [nombre], responsable de la web.
>
> La web no tiene publicidad, no recoge datos de sus visitantes y no está vinculada a ningún partido ni administración. Sus
> datos propios pueden reutilizarse con licencia CC BY 4.0. La inteligencia artificial se usa para localizar documentos y
> preparar borradores, pero las cifras se calculan con programas deterministas y nada se publica sin revisión humana.
>
> **Sobre Revisando Promesas.** [Una o dos frases del propietario: quién está detrás y cómo se financia.]
>
> **Contacto de prensa:** [nombre] · [correo] · [dominio]/prensa (logotipos, imágenes y cifras actualizadas).

Comprobaciones antes de enviarla: las cifras coinciden con `/prensa` ese día; la toma de posesión está publicada en el BOE;
la composición del Gobierno (qué partidos) está confirmada en el BOE, y si no, se reescribe el titular.

## 7. Correos de presentación

Reglas: un correo por persona o redacción (nunca en copia visible a varios), dirección pública de la redacción o formulario
de contacto del medio, el mismo día para todos los medios, un solo recordatorio como máximo y nunca a quien pida no recibir más.

**A medios (secciones de política o de datos):**
> Asunto: Revisando Promesas: las promesas del nuevo Gobierno, con cita literal y datos oficiales (embargo hasta el [fecha], 9:00)
>
> Buenos días:
>
> Le escribo para presentarle Revisando Promesas ([dominio]), una web independiente que abre el [fecha] y que reúne [cifra]
> promesas de los programas de [partidos], cada una con su cita literal, su página y su plazo, junto a [cifra] estadísticas
> oficiales para comprobar su cumplimiento.
>
> Le adjunto la nota de prensa, embargada hasta el [fecha] a las 9:00. En [dominio]/prensa tiene las cifras actualizadas,
> logotipos e imágenes, y los datos se pueden reutilizar citando la fuente (CC BY 4.0).
>
> Quedo a su disposición para cualquier consulta.
>
> Un saludo,
> [firma]

**A verificadores y organizaciones de transparencia:**
> Asunto: Datos abiertos sobre las promesas del Gobierno, por si le son útiles
>
> Buenos días:
>
> Hemos creado Revisando Promesas ([dominio]), una web independiente que sigue las promesas de los partidos del Gobierno con su cita
> literal, su plazo y los datos oficiales. Todo el trabajo propio se puede descargar en [dominio]/datos con licencia CC BY 4.0,
> y el método está publicado en [dominio]/metodologia.
>
> Si en algún momento detectan un error, nos ayudaría mucho que nos lo indiquen: lo corregiremos y quedará registrado en el
> historial público de correcciones. También estaremos encantados de escuchar cualquier sugerencia sobre el método.
>
> Un saludo,
> [firma]

**A universidades (departamentos de Ciencia Política, Sociología, Periodismo y másteres de datos):**
> Asunto: Recurso gratuito para clases y trabajos: promesas electorales y datos oficiales
>
> Buenos días:
>
> Le escribo por si fuera útil para sus clases o para trabajos de fin de grado o de máster. Revisando Promesas ([dominio]) es una
> web independiente que reúne las promesas de los partidos del Gobierno con su cita literal y su plazo, y las compara con
> estadísticas oficiales. Los datos se descargan en abierto (CC BY 4.0) y el método es público.
>
> Si su departamento tiene interés en usarla, en analizar el método o en proponer mejoras, estaremos encantados de colaborar.
>
> Un saludo,
> [firma]

**A las personas de la prueba previa (P4):**
> Asunto: ¿Me ayudas a probar una web antes de abrirla?
>
> Hola, [nombre]:
>
> Estoy preparando Revisando Promesas, una web que sigue las promesas del Gobierno con su cita literal y los datos oficiales, y
> antes de abrirla al público me gustaría que la probaran personas de perfiles y opiniones distintas.
>
> Te pediría unos 20 minutos durante las próximas dos semanas: entrar en [dirección de prueba], mirar lo que te interese y
> contarme por el buzón de la web ([dirección]/buzon) cualquier cosa que no se entienda, que parezca sesgada o que esté mal.
> Las críticas son lo más útil.
>
> Por favor, no la compartas todavía. ¡Gracias!
>
> [firma]

**Publicación única en comunidades (Menéame, foros de datos abiertos):**
> Revisando Promesas: las promesas del Gobierno con cita literal, plazo y datos oficiales para comprobarlas. Método público y datos
> descargables (CC BY 4.0). [enlace]

Antes de publicar en una comunidad, leer sus normas (algunas no admiten que el autor enlace su propia web).

## 8. Plantillas de publicaciones

Cada publicación lleva **un solo enlace** (a la ficha o a la página concreta) y, si se puede, una imagen con la cifra y su
fuente. Nunca se publica una cifra sin su organismo y su fecha. Claude rellena los huecos; el propietario aprueba.

1. **Lanzamiento (fijada):**
   > Hoy toma posesión el nuevo Gobierno y empieza a contar el tiempo de sus promesas. En Revisando Promesas puedes ver las [cifra]
   > promesas de [partidos], con su cita literal, su plazo y los datos oficiales para comprobarlas. Sin opiniones: con fuentes.
   > [dominio]

2. **Cómo funciona:**
   > Cada promesa tiene su ficha: la frase exacta del programa, la página, el plazo y cómo se va a medir. Cada dato, su
   > organismo y su fecha. Y cada corrección queda a la vista. Así funciona: [dominio]/metodologia

3. **Una promesa concreta:**
   > Prometido: «[cita literal]» (programa de [partido], p. [n]).
   > Plazo: [plazo]. Estado: [estado].
   > Qué dicen los datos: [dato] según [organismo] ([periodo]).
   > Ficha completa: [enlace]

4. **Sale un dato oficial (IPC, paro, EPA, afiliación…):**
   > [Organismo] ha publicado hoy [nombre del dato]: [valor] en [periodo]. Está relacionado con [n] promesas del Gobierno.
   > Que un dato cambie no demuestra por sí solo que sea por la acción del Gobierno. Datos e histórico: [enlace]

5. **La semana de las promesas (cada lunes):**
   > La semana de las promesas ([fechas]):
   > · [Hecho 1, con su fuente]
   > · [Hecho 2, con su fuente]
   > · [Corrección, si la hubo]
   > Todo, con enlaces: [dominio]

6. **Cambio de estado de una promesa:**
   > Cambia el estado de una promesa de [partido]: «[resumen neutral]» pasa a [estado]. Motivo: [norma o dato oficial, con
   > fecha]. Cita, prueba y método: [enlace]

7. **Plazo que vence:**
   > El [fecha] vence el plazo de esta promesa de [partido]: «[cita breve]». Estado a hoy: [estado]. Ficha: [enlace]

8. **Corrección (siempre, aunque sea pequeña):**
   > Corrección: en la ficha [nombre] decíamos [lo anterior]. Lo correcto es [lo nuevo], según [fuente]. Gracias a [quien
   > avisó, si lo autoriza]. Todas las correcciones: [dominio]/correcciones

9. **Estadística nueva en la web:**
   > Nueva estadística en la web: [nombre], de [organismo], con datos desde [año]. Sirve para seguir [n] promesas. [enlace]

10. **Por qué todo está en «No evaluable» (primeras semanas):**
    > ¿Por qué todas las promesas aparecen como «No evaluable»? Porque la evaluación empieza con la toma de posesión: antes no se
    > puede cumplir ni incumplir nada. Desde ese día cuentan los plazos. Más preguntas: [dominio]/preguntas-frecuentes

11. **Resumen mensual:**
    > Estado de las promesas a [fecha]: [recuento por estado, en texto]. [Partido 1]: … [Partido 2]: … Las promesas compartidas
    > cuentan para los dos. Detalle: [enlace]

12. **Hito (100 días, 6 meses, 1 año):**
    > [Hito] del Gobierno: [recuento por estado]. Las promesas con plazo vencido: [n]. Cifras, fuentes y método: [enlace]

13. **Barómetro del CIS:**
    > Qué preocupa a los españoles según el barómetro del CIS de [mes]: [tema 1] ([%]), [tema 2] ([%]), [tema 3] ([%]), y cuántas
    > promesas hay en cada área. Fuente: Centro de Investigaciones Sociológicas. [enlace]

14. **Datos abiertos:**
    > Todo el trabajo de Revisando Promesas se puede descargar y reutilizar citando la fuente (CC BY 4.0): promesas, citas,
    > evaluaciones y correcciones. [dominio]/datos

15. **Invitación al buzón:**
    > ¿Ves un error, falta una promesa o eres una persona aludida y quieres responder? Escríbenos por el buzón con la fuente.
    > Lo revisamos todo y las correcciones quedan a la vista. [dominio]/buzon

16. **Hitos de la legislatura (constitución de las Cortes, investidura…):**
    > Hoy: [hito], según el BOE ([referencia]). Reloj de la legislatura y próximos pasos: [dominio]

## 9. Respuestas tipo

Regla general: **se responde una vez**, con educación, con el enlace a la fuente o al método, y no se sigue la discusión.

| Situación | Respuesta |
|---|---|
| «Sois del PP / de Vox / de la izquierda» | «No estamos vinculados a ningún partido. Cada promesa tiene su cita literal y su fuente, y el método es público para que cualquiera lo compruebe: [dominio]/metodologia. Si ve algo sesgado, díganos qué ficha y lo revisamos.» |
| «¿Por qué solo PP y Vox?» | «Porque son los partidos que forman el Gobierno. Seguimos las promesas de quien gobierna, sea quien sea.» (Mientras no lo confirme el BOE: «…que, según los resultados, formarán el Gobierno».) |
| «¿Y el Gobierno anterior?» | «La web empieza con este Gobierno. Es una buena idea para más adelante; la apuntamos.» |
| Alguien señala un error con fuente | «Gracias. Lo revisamos y, si es un error, lo corregimos y queda en el historial: [dominio]/correcciones.» Después, publicar la corrección (plantilla 8) |
| Alguien señala un error sin fuente | «Gracias. ¿Nos puede indicar la fuente? Puede escribirnos por el buzón: [dominio]/buzon.» |
| Un cargo o partido pide rectificar | Responder en privado, con educación, pidiendo la fuente; revisarlo; contestar en pocos días. Si hay amenaza legal, **no responder sin consultar antes a un abogado** |
| «¿Quién os paga?» | «[Respuesta del propietario sobre financiación]. No tenemos publicidad ni financiación de partidos. Más en [dominio]/preguntas-frecuentes.» |
| «Esto lo hace una IA» | «La IA ayuda a localizar documentos y a preparar borradores. Las cifras se calculan con programas, y nada se publica sin revisión de una persona.» |
| Un periodista pide una entrevista | Agradecer, pedir el tema y el plazo, y preparar las respuestas con Claude antes de contestar |
| Insultos, burlas o acoso | **No responder.** Silenciar o bloquear. Si hay amenazas, guardar capturas y denunciarlas |
| Un dato «mejora» y alguien lo celebra o lo critica como logro del Gobierno | «El dato es [dato] según [organismo]. Que mejore o empeore no demuestra por sí solo que sea por la acción del Gobierno.» |

## 10. Calendario de los primeros 100 días

El día D es el de la toma de posesión (o el siguiente laborable). Las fechas se fijarán cuando estén publicadas en el BOE.

| Cuándo | Qué |
|---|---|
| Ya | Reservar los nombres en redes (nivel 0 de § 4). Correo con el dominio cuando exista |
| 23-12-2026 | Constitución de las Cortes (fecha publicada en el BOE): publicación «hitos de la legislatura» (plantilla 16), solo si ya hay redes |
| D-21 a D-7 | Apertura discreta y prueba previa (P4). Lista de contactos (P6) |
| D-7 | Nota de prensa aprobada (P7). Publicaciones del día D preparadas y programadas |
| D-2 | Envío de la nota con embargo a agencias y medios |
| **D** | Lanzamiento (plan, § 6): plantilla 1 a las 9:00 y plantilla 3 por la tarde |
| D+1 a D+7 | Plantillas 2 y 10 (cómo funciona; por qué «No evaluable»). Correos a verificadores y universidades |
| Semanas 2 a 4 | Rutina de los lunes (plantilla 5) y datos oficiales que salgan (plantilla 4) |
| D+30 | Primer resumen mensual (plantilla 11). Revisión del plan con datos reales: qué red funciona y cuál se deja |
| Semanas 5 a 13 | Rutina de los lunes, datos oficiales, cambios de estado y plazos (plantillas 6 y 7) |
| D+60 | Segundo resumen mensual |
| **D+100** | Informe de los 100 días (plantilla 12) y nota de prensa breve con las cifras del día |

## 11. Banco de ideas (todas gratuitas)

Ideas para cuando haya tiempo, ordenadas de más a menos útiles según Claude. Cada una se decide por separado; las marcadas con
✋ necesitan autorización del propietario porque publican algo o tocan cuentas o servicios externos.

**En la web (las hace Claude):**
1. **Imagen para compartir de cada promesa y cada estadística**: al compartir una ficha sale su cita o su cifra en la imagen.
   Multiplica la difusión sin esfuerzo.
2. **Imagen semanal automática** con la cifra de la semana y su fuente, lista para descargar y publicar.
3. **«Publicaciones sugeridas» en el panel** (T12): los textos de § 8 ya rellenados, para copiar con un clic.
4. **Calendario de plazos**: qué promesas vencen este mes. Muy útil para periodistas.
5. **Código para insertar** una ficha en otras webs (blogs, medios), sin rastreadores.
6. **Seguir una promesa concreta** por RSS (un canal por área o por promesa).
7. **Versión en inglés** de las páginas principales para la prensa internacional; más adelante, lenguas cooficiales.
8. **Informe trimestral en PDF** generado por la web, para enviar a la prensa.

**Fuera de la web (las hace el propietario, con borradores de Claude):**
9. ✋ Ofrecer los datos a verificadores para que los usen en su trabajo (correo de § 7).
10. ✋ Charlas o seminarios en universidades, presenciales o en línea.
11. ✋ Propuestas de trabajos de fin de grado o de máster que usen los datos.
12. ✋ Publicar el código en GitHub con una buena descripción (si se decide la licencia, tarea «licencia-codigo»).
13. ✋ Registrar los datos en el catálogo de datos.gob.es si admite iniciativas privadas (comprobar antes).
14. ✋ Participar como invitado en pódcast o programas de radio sobre política o datos.
15. ✋ Un canal en Mastodon (comunidad de transparencia y datos abiertos), si hay tiempo.
16. ✋ Hilo de agradecimiento público a quien ayude a corregir errores (con su permiso).

**Lo que no se hace:** anuncios pagados, compra de seguidores, sorteos, mensajes masivos no solicitados, pedir a un partido o
cargo que la difunda, publicar sondeos o intención de voto, crear la página de Wikipedia de la propia web, o responder a
provocaciones.
