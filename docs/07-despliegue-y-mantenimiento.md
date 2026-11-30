# 07 · Despliegue y mantenimiento

> Este documento se completará con instrucciones paso a paso (con capturas de texto de lo que debe aparecer) cuando se llegue a cada fase. Ningún despliegue se hace sin autorización del propietario.

## 1. Cuentas necesarias (todas gratuitas)

| Cuenta | Para qué | Fase |
|---|---|---|
| GitHub | Guardar el código y ejecutar automatizaciones | 4 |
| Cloudflare | Alojar la web, la base de datos y las tareas programadas | 4 |
| Google Cloud (solo clave de YouTube Data API) | Leer metadatos de canales oficiales | 13 |
| Anthropic Console (opcional, de pago por uso) | IA para extraer candidatos | 13, solo con autorización |

## 2. Flujo de despliegue

1. Cambio de código → pruebas automáticas en GitHub Actions.
2. Si pasan → despliegue a **preproducción** (`*.workers.dev`).
3. Revisión del propietario en preproducción.
4. Con su autorización → despliegue a **producción**.
5. Las migraciones de base de datos se aplican primero en preproducción y, tras comprobación, en producción. Nunca migraciones que borren datos sin autorización expresa.

## 3. Mantenimiento periódico

| Frecuencia | Tarea | Quién |
|---|---|---|
| Semanal | Revisar bandeja de candidatos y sugerencias | Revisor/editor |
| Mensual | Leer informe de cobertura y fuentes caídas | Propietario |
| Trimestral | Actualizar dependencias, revisar conectores ante cambios de API | Claude Code |
| Anual | Renovar dominio; revisar avisos legales de las fuentes; restaurar una copia de seguridad de prueba | Propietario + Claude Code |
| Ante cambio de base estadística | Registrar enlace de series y nota metodológica | Claude Code + aprobación |
