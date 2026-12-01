# Estado del proyecto

**Última actualización:** 01-12-2026
**Fase actual:** Fases 5 y 12 completadas, aprobadas y publicadas en la web de pruebas (01-12-2026). Fase 13 (buscador por reglas) y Fase 14 (bandeja de candidatos) publicadas en la web de pruebas; 933 candidatos pendientes de revisión.

## Terminado y probado
- **Indicador de viviendas terminadas (Ministerio de Vivienda)**: fichas aprobadas, datos 2018-01 a 2026-06 en pruebas y enlazado con PP-VIV-0001.
- **Copia de seguridad diaria cifrada** en GitHub Actions: primera copia correcta el 01-12-2026 (se conserva 90 días).
- **Datos abiertos (RNF-6)**: `/datos` con descargas CSV y JSON de lo publicado, publicada en pruebas.
- **Fase 5 (diseño)** y **portada con la lista completa del CIS** (M-017): validadas por el propietario y publicadas en pruebas.
- **Fase 12 (comparador PP y VOX)**: `/comparador`, aprobado y publicado en pruebas.
- **Fases 0–4** — Entorno, especificaciones, metodología, arquitectura, base de datos y aplicación en Cloudflare.
- **Fases 9–11** — Conectores, motor de indicadores (6 fichas aprobadas, 422 datos oficiales), gráficas e históricos.
- **Fases 7–8 (sistema)**:
  - Fichas de compromiso y evidencia en `data/` con validación automática (cita literal, página/minuto, atribución por partido, huella).
  - Importación siempre "en revisión"; aprobación y publicación solo por un editor, con auditoría.
  - Migración 0009 (página obligatoria, evidencia aprobada para publicar, correcciones públicas obligatorias tras publicar) aplicada en local y staging.
  - Herramientas de evidencias: huella SHA-256, comprobación de enlaces, búsqueda de copia archivada.
  - Páginas `/compromisos` (con filtros) y `/compromisos/{CÓDIGO}`; probadas con datos ficticios solo en local (borrados después).
  - 131 pruebas automáticas superadas.

  - **Lote 1 publicado en la web de pruebas**: 20 compromisos (9 PP, 9 VOX, 2 compartidos) de los programas oficiales, 22 citas verificadas palabra por palabra contra el PDF, aprobados por el propietario. https://auditagobierno-staging.ag-web.workers.dev/compromisos

- **Metodologías (sistema)**: formato versionado, importación sin aprobar, aprobación con auditoría, migración 0010, sección «Cómo se evaluará» en la ficha pública; 135 pruebas.

- **Fase 16**: datos diarios (indicadores + BOE) y comprobaciones mensuales (derogaciones, enlaces, informe público) en GitHub Actions sobre la base de pruebas; alertas del BOE solo para revisión humana; secretos guardados.
- **Transparencia**: páginas `/metodologia`, `/fuentes` (catálogo vigilado con última comprobación) y `/correcciones`; aviso de corrección en fichas.

- **Fase 6 (panel)**: `/admin` con resumen, compromisos, metodologías, indicadores, alertas del BOE, estado del sistema, historial, usuarios y configuración; acciones auditadas; seguridad en tres capas. En la web de pruebas está protegido por Cloudflare Access (toda la web de pruebas pide inicio de sesión) y el propietario ya ha entrado.

## Parcial
- **Fase 15 (buzón ciudadano)**: hecho y probado de principio a fin en local (envío, panel, borrado); en pruebas queda cerrado hasta crear la protección Turnstile (guía 05).
- **Textos legales**: `/aviso-legal` y `/privacidad` en borrador con huecos para los datos del titular.
- **Fase 17 (seguridad)**: CSP con huellas, cabeceras de seguridad y prueba integral de toda la web, probadas con la versión compilada y publicadas en la web de pruebas (autorizado). Falta comprobarlas con sesión iniciada en la web de pruebas.
- **Fase 14 (bandeja de candidatos)**: `/admin/candidatos` publicada en pruebas con 933 candidatos pendientes (732 PP, 201 VOX). Falta revisarlos y preparar las fichas de lo aceptado. En la base local, un candidato de índice quedó «aceptado» por error durante la prueba de la tecla Intro (solo local; corregido el panel).
- **Fase 13 (buscador por reglas)**: hecho y probado en local con los programas de 2026 (21 de 22 compromisos registrados reconocidos; unas 320 medidas para revisar). Falta la vigilancia de fuentes nuevas.
- En la base local, los 20 compromisos están publicados con el editor de prueba local (copia de lo aprobado en pruebas) para revisar el diseño; no afecta a staging ni producción.
- Las 20 metodologías están aprobadas y visibles en cada ficha de la web de pruebas, pero aún no hay evaluaciones: los compromisos siguen "No evaluable" hasta la toma de posesión.
- Aunque se aprueben, la evaluación empieza con la toma de posesión del Gobierno (aún no publicada en el BOE).
- El flujo de corrección pública de compromisos ya publicados está garantizado por la base de datos, pero aún no tiene script ni pantalla.

## Pendiente del propietario
- Revisar candidatos en `/admin/candidatos` (empezando por los temas del CIS). Mañana (02-12) se podrán fusionar las actualizaciones #3, #5 y #6 de Dependabot.
- Validar la sección «Cómo se evaluará» en la web de pruebas y elegir el siguiente paso.

## Avisos
- Cambios de las metodologías aún no guardados en Git ni subidos a GitHub.
- Producción sigue sin tocar (migración 0007, sin datos).
- 5 propuestas de Dependabot abiertas: no fusionar #2 (TypeScript 7) ni #4 (@types/node 26).
