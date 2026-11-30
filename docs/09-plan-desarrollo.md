# 09 · Plan de desarrollo priorizado

## 1. Estrategia

Primero una **versión mínima fiable (MVP)** que sea útil sin IA: compromisos introducidos y revisados a mano desde los programas electorales, indicadores oficiales de INE/Eurostat/BOE con gráficas, metodología pública. Después, el investigador automático.

Ventana temporal favorable: las elecciones fueron el 29-11-2026 y la investidura se espera, según la prensa, hacia finales de diciembre o enero. **Objetivo: tener el MVP en preproducción antes de la toma de posesión**, para registrar los valores iniciales de los indicadores en la fecha de referencia.

## 2. Fases, dependencias, dificultad y riesgos

| Fase | Contenido | Depende de | Dificultad | Riesgos principales | Acción del propietario |
|---|---|---|---|---|---|
| 0 | Auditoría del entorno | — | Baja | — | ✅ Hecha |
| 1 | Especificaciones y metodología | 0 | Media | Decisiones metodológicas abiertas | **Aprobar metodología v0.1** |
| 2 | Arquitectura técnica | 1 | Media | Límites del plan gratuito | Aprobar arquitectura |
| 3 | Base de datos y migraciones | 2 | Media | Modelo incompleto → se diseña ampliable | — |
| 4 | Estructura de la aplicación (monorepo, Astro, pruebas, CI) | 3 | Media | — | Crear cuentas GitHub y Cloudflare (guiado) |
| 5 | Diseño visual del portal + estados vacíos | 4 | Media | Parecer partidista u oficial | Elegir entre 2–3 propuestas visuales |
| 6 | Panel de administración básico + Cloudflare Access | 4 | Media-alta | Configuración de Access | Iniciar sesión en Access (guiado) |
| 7 | Sistema de compromisos (fichas, filtros, flujo de publicación) | 3, 6 | Media | — | — |
| 8 | Evidencias (hash, archivo, enlaces) | 7 | Media | Derechos de autor | — |
| 9 | Conectores INE, Eurostat, BOE | 3 | Media-alta | Cambios de base y de API | — |
| 10 | Motor de indicadores y evaluación (determinista, con pruebas) | 7, 9 | Alta | Errores de fórmula → pruebas exhaustivas | Aprobar fichas metodológicas de indicadores |
| 11 | Gráficas e históricos | 9, 10 | Media | Gráficas engañosas → reglas de diseño (ejes, rupturas de serie) | — |
| **— MVP en preproducción —** | | | | | **Revisión del propietario** |
| 12 | Comparador PP–Vox | 7, 10 | Media | Comparaciones forzadas | — |
| 13 | Investigador automático (reglas → IA opcional) | 7, 8 | **Muy alta** | Falsos positivos, derechos, bloqueos, coste | **Autorizar presupuesto de IA** (o no) |
| 14 | Bandeja de revisión humana | 13 | Media | — | — |
| 15 | Buzón ciudadano | 6 | Media | Spam, datos personales | — |
| 16 | Automatizaciones programadas | 9, 13 | Media | Límites de CPU gratuita; inactividad de GitHub | — |
| 17 | Seguridad y pruebas integrales | todas | Media | — | — |
| 18 | Despliegue público | 17 | Media | Legal | **Autorizar dominio, textos legales y publicación** |
| 19 | Monitorización y mantenimiento | 18 | Baja | — | Revisión mensual |

Orden propuesto de ejecución real: 1 → 2 → 3 → 4 → 9 (en paralelo con 5) → 6 → 7 → 8 → 10 → 11 → MVP → 12 → 15 → 13 → 14 → 16 → 17 → 18 → 19.
Motivo: los conectores (9) no dependen de la interfaz y conviene empezar pronto a capturar datos antes de la toma de posesión.

## 3. Costes estimados

| Concepto | Coste | Cuándo | ¿Requiere autorización? |
|---|---|---|---|
| GitHub (repositorio + Actions) | 0 € | Fase 4 | No (gratuito) — sí para crear la cuenta |
| Cloudflare Workers, D1, R2, Access, Turnstile, Cron | 0 € en plan gratuito | Fase 4 | No |
| Cloudflare Workers Paid (solo si hiciera falta) | ≈ 5 USD/mes | Si se superan límites | **Sí** |
| Dominio `.es` / `.com` | Del orden de 10–20 €/año cada uno (precio exacto según registrador; verificar) | Fase 18 | **Sí** |
| YouTube Data API | 0 € (cuota gratuita) | Fase 13 | No |
| IA (API de Anthropic, pago por uso) | Ver abajo | Fase 13 | **Sí** |

### Presupuesto de IA (estimación, precios publicados nov-2026 por millón de tokens)

| Modelo | Entrada | Salida | Uso propuesto |
|---|---|---|---|
| Claude Haiku 5.5 | 0,10 USD | 0,50 USD | Clasificación semanal de documentos nuevos |
| Claude Sonnet 5.5 | 2 USD | 10 USD | Extracción inicial de programas electorales (mayor precisión) |

La API por lotes (Batch) cuesta un 50 % menos; el caché de instrucciones repetidas reduce más el coste de entrada.

- **Carga inicial** (programas electorales de PP y Vox + documentos de campaña, supuesto ≈ 0,5–1 millón de tokens de entrada y ≈ 0,15–0,3 millones de salida, con Sonnet 5.5): ≈ **3–6 USD**; con margen por repeticiones y pruebas, **tope propuesto 15 USD**.
- **Mantenimiento semanal** (≈ 50–150 documentos nuevos/semana de ≈ 3.000 tokens, con Haiku 5.5): **< 1 USD/mes**.
- **Tope mensual propuesto: 10 €**, configurado también en la consola del proveedor.

Alternativa sin coste: extracción por **reglas** (verbos de compromiso, cifras, plazos) + revisión humana. Funciona, pero propone más candidatos falsos y necesita más tiempo de revisión. Se implementará primero, y la IA se añadirá solo si se autoriza.

> Importante: la suscripción Claude Pro/Max (para usar Claude Code) **no incluye** el uso de la API; la API se factura aparte.

## 4. Riesgos principales del proyecto

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Percepción de sesgo | Muy alto | Metodología pública previa, reglas iguales para todos, historial de correcciones, lenguaje neutro. |
| Atribuciones erróneas | Muy alto | Fuente primaria, revisión humana obligatoria. |
| Carga de revisión humana superior a la disponible | Alto | Priorizar programas electorales y acuerdo de coalición; IA para filtrar; cola ordenada por relevancia. |
| Bloqueos de acceso (Congreso, Interior, Vox) | Medio | Fuentes alternativas oficiales; registro de cobertura; contacto institucional. |
| Cambios de API o de base estadística | Medio | Validación de esquemas, alertas, enlaces de series. |
| Límites del plan gratuito | Bajo-medio | Caché, tareas pesadas en GitHub Actions, opción de 5 USD/mes. |
| Dependencia de una sola persona | Medio | Documentación completa; exportación abierta de datos. |
