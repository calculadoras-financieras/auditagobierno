# 08 · Aspectos legales y derechos de autor (análisis preliminar)

> Esto **no es asesoramiento jurídico**. Antes del lanzamiento público (Fase 18) se recomienda una revisión por un profesional. Normas citadas para orientar el diseño.

## 1. Contenidos y propiedad intelectual (Ley de Propiedad Intelectual)

| Tipo de contenido | Tratamiento en la plataforma |
|---|---|
| Leyes, resoluciones y actos oficiales (BOE, diarios oficiales) | No son objeto de propiedad intelectual (art. 13 LPI). Se pueden citar y enlazar ampliamente. |
| Discursos en sesiones parlamentarias | Reproducibles con fines informativos (art. 33.2 LPI). |
| Datos estadísticos | Información factual; se reutiliza citando la fuente según el aviso legal de cada organismo (CIS: «Fuente: Centro de Investigaciones Sociológicas» y fecha). |
| Datos abiertos de AuditaGobierno (`/datos`) | Datos propios con licencia CC BY 4.0; las citas se exportan como fragmentos breves con enlace al original; las estadísticas, citando al organismo. |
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
| Confusión con un organismo oficial | **Decidido (30-11-2026):** se mantiene "AuditaGobierno" con el aviso "Iniciativa independiente y no gubernamental" visible en cabecera y pie; sin escudos ni estética institucional. |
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

Pendiente (tareas del panel): datos del titular y correo («datos-titular»), licencia del código («licencia-codigo»; hoy el
repositorio no tiene licencia, así que el aviso legal no lo llama «código abierto») y revisión profesional («revision-legal»).
Normativa electoral: la web no publica sondeos ni intención de voto; si alguna vez se hiciera, respetar la prohibición de los cinco
días anteriores a la votación (art. 69.7 LOREG).
