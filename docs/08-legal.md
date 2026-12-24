# 08 · Aspectos legales y derechos de autor (análisis preliminar)

> Esto **no es asesoramiento jurídico**. Antes del lanzamiento público (Fase 18) se recomienda una revisión por un profesional. Normas citadas para orientar el diseño.

## 1. Contenidos y propiedad intelectual (Ley de Propiedad Intelectual)

| Tipo de contenido | Tratamiento en la plataforma |
|---|---|
| Leyes, resoluciones y actos oficiales (BOE, diarios oficiales) | No son objeto de propiedad intelectual (art. 13 LPI). Se pueden citar y enlazar ampliamente. |
| Discursos en sesiones parlamentarias | Reproducibles con fines informativos (art. 33.2 LPI). |
| Datos estadísticos | Información factual; se reutiliza citando la fuente según el aviso legal de cada organismo (CIS: «Fuente: Centro de Investigaciones Sociológicas» y fecha). |
| Datos abiertos de Revisando Promesas (`/datos`) | Datos propios con licencia CC BY 4.0; las citas se exportan como fragmentos breves con enlace al original; las estadísticas, citando al organismo. |
| Programas electorales, notas de prensa, webs de partidos | Obras protegidas: **cita breve** con finalidad de análisis (art. 32 LPI) + enlace al original. No se reproduce el documento completo. |
| Entrevistas en medios, vídeos | Enlace o inserción oficial; transcripción solo de fragmentos breves; no se descarga audio ni vídeo. |
| Transcripciones propias | Fragmentos breves; la transcripción completa solo si la fuente lo permite. |

## 2. Documentos legales que necesitará la web

| Documento | Necesario | Comentario |
|---|---|---|
| Aviso legal | Sí | LSSI-CE: identificación del titular. **Decidido (30-11-2026):** el propietario como persona física al inicio; constitución posterior de una asociación sin ánimo de lucro. |
| Política de privacidad | Sí | Por el buzón ciudadano (RGPD). |
| Política de cookies | Solo si se usan cookies no técnicas | Diseño previsto sin cookies de seguimiento. |
| Condiciones de uso | Recomendable | Licencia de reutilización de los datos propios: **CC BY 4.0** (decidido 30-11-2026). |
| Declaración de independencia | Sí | "Iniciativa independiente y no gubernamental. No tiene carácter oficial ni está vinculada a ningún partido ni administración." |
| Política de correcciones / derecho de réplica | Sí | Canal para que partidos y personas aludidas soliciten correcciones. |

## 3. Riesgos legales y mitigación

| Riesgo | Mitigación |
|---|---|
| Atribuir a alguien una frase que no dijo | Fuente primaria obligatoria, minuto exacto, revisión humana. |
| Confusión con un organismo oficial | **Decidido (30-11-2026):** la web se presenta con el aviso "Iniciativa independiente y no gubernamental" visible en cabecera y pie; sin escudos ni estética institucional. Desde el 24-12-2026 se llama «Revisando Promesas», nombre menos parecido al de un organismo (M-038). |
| Uso indebido de marcas de partidos | No se usan logotipos; solo nombres y siglas. |
| Incumplimiento de condiciones de uso de webs | Respetar robots.txt, agente identificado, frecuencias bajas, uso de APIs públicas. |
| Normativa electoral (periodos de campaña) | La plataforma no publica estimaciones ni intención de voto y no pide el voto. Sí muestra datos del barómetro del CIS sobre los problemas que preocupan (con fuente y fecha; decisión del propietario del 01-12-2026). Revisar con un profesional antes del lanzamiento público y si se publica en periodo electoral. |

## 4. Estado de los textos legales (02-12-2026)

Redactados y publicados como **borrador** (marca visible) en `/aviso-legal` y `/privacidad`, con fecha de última actualización
(`LEGAL_UPDATED` en `apps/web/src/lib/legal.ts`). Todo lo que dicen se ha comprobado contra el sistema real.
- **Aviso legal y condiciones de uso**: titular (LSSI-CE art. 10, con hueco para el NIF si la revisión lo exige), naturaleza no oficial,
  naturaleza de las evaluaciones (análisis propio; correlación ≠ causalidad; hipótesis de Gobierno hasta el BOE; fichas «pendiente de
  revisión»; PP y Vox por separado), uso de herramientas automáticas e IA con aprobación humana (y cálculos deterministas),
  fuentes y cita breve (art. 32 LPI), prevalencia del dato oficial, enlaces externos, licencia CC BY 4.0 de los datos propios
  (M-009; no cubre contenidos de terceros), condiciones de uso, rectificación y réplica, responsabilidad, ley aplicable.
- **Privacidad y cookies**: datos del buzón con base jurídica de cada uno, menores de 14 años, huella de conexión, registros
  técnicos de Cloudflare, declaraciones de cargos públicos (art. 85 RGPD), panel y registro de aprobaciones, encargados
  (Cloudflare y GitHub, copias cifradas 90 días), transferencias a EE. UU., tabla de cookies y almacenamiento (solo técnicos:
  `ag-tema`, Turnstile en el buzón, `CF_Authorization` en el panel), derechos y AEPD. No hay analítica.
- **Buzón**: primera capa informativa junto al formulario (responsable, finalidad, base, derechos, conservación).
- **Pie de todas las páginas**: enlaces a aviso legal, privacidad y cookies; aviso de que prevalece el dato oficial y de que las
  evaluaciones son análisis propios.

Resuelto el 03-12-2026: titular David Romero Bernal y correo contacto@calculadoras-financieras.es (decisión del propietario);
licencia **MIT** del código (archivo `LICENSE`, solo para el código); sin revisión profesional (§ 6).
Normativa electoral: la web no publica sondeos ni intención de voto; si alguna vez se hiciera, respetar la prohibición de los cinco
días anteriores a la votación (art. 69.7 LOREG).

## 5. Registro de actividades de tratamiento (art. 30 RGPD)

Obligatorio aunque el responsable sea una persona física, porque el buzón trata datos de forma continua (no ocasional).
Responsable: David Romero Bernal (persona física), contacto@calculadoras-financieras.es. Sin delegado de protección de datos (no obligatorio).

| Actividad | Finalidad | Datos | Personas | Base jurídica | Conservación | Encargados / transferencias |
|---|---|---|---|---|---|---|
| Buzón ciudadano | Revisar avisos de errores, sugerencias y réplicas; responder | Texto y enlace; correo (opcional); huella cifrada de la conexión | Personas que escriben | Interés legítimo (texto, huella); consentimiento (correo) | Correo y huella: 180 días (borrado automático); texto: mientras documente la revisión | Cloudflare (EE. UU., DPF/CCT); GitHub (copias cifradas 90 días; EE. UU., DPF/CCT) |
| Publicación de declaraciones | Documentar compromisos políticos públicos | Nombre de partidos y cargos públicos, declaraciones públicas en su actividad política, fuente | Partidos y cargos públicos | Interés legítimo y libertad de información (art. 6.1.f y art. 85 RGPD); datos hechos manifiestamente públicos (art. 9.2.e) | Mientras exista la web (histórico inmutable; correcciones a la vista) | Cloudflare |
| Panel y registro de aprobaciones | Acceso y trazabilidad de cada publicación | Nombre y correo de editores; fecha y acción | Titular y editores | Interés legítimo (responsabilidad editorial) | Mientras exista la web | Cloudflare (Access) |
| Protección contra abusos | Seguridad del servicio | Señales técnicas del navegador (Turnstile), registros de Cloudflare | Visitantes del buzón y de la web | Interés legítimo (seguridad) | Según Cloudflare (días) | Cloudflare |

**Medidas de seguridad:** HTTPS, cabeceras y CSP estrictas, panel tras Cloudflare Access, mínimo privilegio, huella de conexión
con clave secreta (sin IP), borrado automático a los 180 días, copias cifradas AES-256 con clave solo del titular, sin
analítica ni cookies de seguimiento (docs/06-seguridad.md).

**Brechas de seguridad:** quien detecte una brecha avisa al titular de inmediato; el titular valora el riesgo y, salvo que sea
improbable que afecte a los derechos de las personas, la notifica a la AEPD en 72 horas (sede electrónica de la AEPD) y, si el
riesgo es alto, a los afectados. Cada brecha se anota aquí (fecha, qué pasó, datos afectados, medidas), aunque no se notifique.
Registro de brechas: ninguna a 03-12-2026.

**Evaluación de impacto:** no se considera necesaria (no hay tratamiento a gran escala de datos sensibles, ni perfiles, ni
vigilancia sistemática). Se revisará si cambia el tratamiento (por ejemplo, si se añade analítica, registro de usuarios o
comentarios públicos).

## 6. Revisión conservadora de los textos (03-12-2026)

El propietario decidió no encargar una revisión a un abogado y pidió a Claude una revisión **conservadora**. **Aviso:** Claude no
es abogado y esta revisión no es asesoramiento jurídico; reduce los riesgos, pero no los elimina. Si algún día llega una
reclamación formal, un requerimiento o una amenaza de demanda, conviene consultar a un profesional antes de responder (los
colegios de abogados tienen servicios de orientación gratuita).

**Cambios hechos en los textos** (`/aviso-legal`, `/privacidad`):
- Titular sin actividad económica (sin publicidad, ventas ni ingresos). Por eso **no se publica el NIF ni el domicilio**: la
  identificación con nombre y correo es suficiente para una web personal sin actividad económica, y publicar el domicilio de
  quien audita a un Gobierno sería un riesgo para su seguridad. Si algún día hubiera ingresos (donaciones, publicidad,
  subvenciones), revisar este punto (LSSI-CE art. 10) y valorar un apartado de correos.
- Evaluaciones amparadas en las libertades de información y expresión (art. 20 CE): se evalúan compromisos, no personas;
  «Incumplido» nunca implica mentira, mala fe ni irregularidad. Es la principal protección frente a reclamaciones por el honor
  (LO 1/1982): hechos con fuente, juicios sobre actuaciones públicas y nada sobre la vida privada.
- Responsabilidad editorial del titular sobre todo lo publicado, también lo preparado con IA (transparencia del Reglamento
  europeo de IA, art. 50: el contenido revisado por una persona con responsabilidad editorial no necesita etiqueta adicional,
  pero se explica igualmente).
- Nombres y siglas de partidos como marcas de sus titulares, usados solo para identificarlos (uso descriptivo, art. 37 de la
  Ley de Marcas); sin logotipos ni fotografías de personas.
- Derecho de réplica: respuesta en un máximo de siete días a quien deja correo y, si la petición está justificada, corrección
  y nota con la versión de la persona o partido aludido. **Compromiso del titular: cumplir ese plazo.**
- Periodos electorales: sin encuestas, sin propaganda y sin sondeos en los cinco días anteriores a una votación (art. 69.7 LOREG).
- Fuero de los consumidores respetado (no se impone un juzgado).
- Privacidad: responsable como persona física; datos sensibles en el buzón (no se usan y se pueden borrar; no se deduce la
  ideología); datos del titular publicados por su decisión; seguridad y notificación de brechas; sin delegado (no obligatorio).
- Registro de actividades de tratamiento (§ 5).

**Comprobado sin cambios:** cookies (solo técnicas; no requiere aviso de consentimiento), menores de 14 años, base jurídica de
cada tratamiento, transferencias internacionales (Cloudflare y GitHub, con el Marco de Privacidad UE-EE. UU. o cláusulas tipo),
citas breves con fuente (art. 32 LPI), reutilización de datos oficiales (Ley 37/2007) y del CIS, licencias (CC BY 4.0 para
los datos, MIT para el código).

**Riesgos que quedan (y cómo se reducen):**
| Riesgo | Reducción |
|---|---|
| Reclamación de un cargo o partido por una evaluación o una cita | Cita literal con documento y página; método público; réplica en 7 días; correcciones a la vista; nunca juicios sobre personas |
| Error en un dato | Prevalece el dato oficial (aviso visible); corrección pública rápida |
| El correo de contacto es de otro proyecto del titular (calculadoras-financieras.es) | Recomendado: un correo propio de la web cuando exista el dominio (tarea «Correo con el dominio» del plan de lanzamiento) |
| Mensajes del buzón con datos de terceros | No se publican; se pueden borrar; aviso en el formulario |
| Cambio de la normativa | Revisar estos textos una vez al año y cuando cambie el tratamiento |

**Pendiente:** que el titular lea `/aviso-legal` y `/privacidad` y apruebe los textos; entonces `LEGAL_DRAFT = false` y
desaparece la marca de borrador.

