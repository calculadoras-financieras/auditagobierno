# Tareas pendientes

## Propietario (decisiones)
- [x] Aprobar metodología y arquitectura (30-11-2026).
- [x] Decisiones abiertas resueltas (30-11-2026): M-005, M-006, M-009 a M-012 en `DECISIONS.md`.
- [ ] Más adelante: constituir una asociación sin ánimo de lucro como titular (M-010).
- [x] Autorizar la Fase 3.
- [x] Autorizar la Fase 4.
- [ ] Crear cuentas de GitHub y Cloudflare siguiendo `docs/guias/01-cuentas-github-cloudflare.md` y enviar el correo "noreply" de GitHub.
- [ ] Autorizar: crear el repositorio público y subir el código; crear las bases de datos D1 en Cloudflare.

## Técnico (siguiente fase)
- [ ] Antes de hacer público el repositorio (M-011): el commit 8a33559 tiene como autor el correo personal configurado en Git → reescribir el autor con el correo noreply (requiere autorización) y revisar que no haya otros datos personales.
- [ ] Fase 5: incluir el aviso "Iniciativa independiente y no gubernamental" en cabecera y pie (M-012).
- [x] Fase 3: migraciones SQL de D1 escritas y probadas (44 pruebas + D1 local).
- [x] Fase 4 (parte local): monorepo, Astro + Cloudflare, D1 local, Vitest, comprobación de tipos, CI y Dependabot. Probado.
- [ ] Fase 4 (parte remota): iniciar sesión `gh` y `wrangler`; sustituir el autor de los commits por el correo noreply de GitHub; crear repositorio público y comprobar que la CI pasa en GitHub; crear D1 `auditagobierno-staging` y `auditagobierno-prod` y poner sus ids en `apps/web/wrangler.jsonc` (entornos).
- [ ] Cargar la legislatura XVI cuando el BOE publique la proclamación de electos (estado `hipotesis` hasta entonces).
- [ ] Localizar las URL oficiales de los programas electorales 2026 de PP y Vox.
- [ ] Lista definitiva de 10–15 indicadores del MVP con sus códigos de serie verificados.
- [ ] Investigar acceso a datos abiertos del Congreso (descargas directas) y Seguridad Social.
- [ ] Confirmar en Fase 13 las condiciones de la YouTube Data API sobre subtítulos.
