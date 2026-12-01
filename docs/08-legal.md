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
