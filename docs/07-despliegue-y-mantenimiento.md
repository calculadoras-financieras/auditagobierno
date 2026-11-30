# 07 · Despliegue y mantenimiento

> Este documento se completará con instrucciones paso a paso (con capturas de texto de lo que debe aparecer) cuando se llegue a cada fase. Ningún despliegue se hace sin autorización del propietario.

## 1. Cuentas necesarias (todas gratuitas)

| Cuenta | Para qué | Fase |
|---|---|---|
| GitHub | Guardar el código y ejecutar automatizaciones | 4 |
| Cloudflare | Alojar la web, la base de datos y las tareas programadas | 4 |
| Google Cloud (solo clave de YouTube Data API) | Leer metadatos de canales oficiales | 13 |
| Anthropic Console (opcional, de pago por uso) | IA para extraer candidatos | 13, solo con autorización |

## 1.1 Recursos creados (30-11-2026, autorizados por el propietario)

| Recurso | Nombre | Detalle |
|---|---|---|
| Repositorio GitHub (público) | `calculadoras-financieras/auditagobierno` | https://github.com/calculadoras-financieras/auditagobierno |
| D1 pruebas | `auditagobierno-staging` | Región Europa occidental (WEUR); migraciones 0001–0008; 6 indicadores aprobados y 422 observaciones |
| D1 producción | `auditagobierno-prod` | Región WEUR; migraciones 0001–0007 aplicadas; **sin datos publicados** |
| Worker de pruebas | `auditagobierno-staging` | https://auditagobierno-staging.ag-web.workers.dev (aviso "versión de desarrollo", `noindex`) |
| Worker de producción | `auditagobierno` | **No desplegado** (Fase 18) |

## 1.2 Comandos (los ejecuta Claude Code desde `apps/web`)

```bash
# Migraciones en remoto
npx wrangler d1 migrations apply DB --remote --env staging
npx wrangler d1 migrations apply DB --remote --env production   # solo con autorización

# Desplegar la web de pruebas (Astro 7 compila una vez por entorno)
CLOUDFLARE_ENV=staging npx astro build && npx wrangler deploy
```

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
