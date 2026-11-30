# Tareas pendientes

## Propietario (decisiones)
- [x] Aprobar metodología y arquitectura (30-11-2026).
- [x] Decisiones abiertas resueltas (30-11-2026): M-005, M-006, M-009 a M-012 en `DECISIONS.md`.
- [ ] Más adelante: constituir una asociación sin ánimo de lucro como titular (M-010).
- [x] Autorizar la Fase 3.
- [x] Autorizar la Fase 4.
- [x] Cuentas de GitHub y Cloudflare conectadas; correo noreply configurado.
- [x] Autorizadas y hechas: corrección de autor, repositorio público, D1 staging/prod, web de pruebas.
- [ ] Validar la Fase 4 abriendo la web de pruebas: https://auditagobierno-staging.ag-web.workers.dev
- [ ] Elegir la siguiente fase (propuesta: Fase 9 conectores INE/Eurostat/BOE para empezar a capturar datos antes de la toma de posesión, o Fase 5 diseño visual).
- [ ] (Opcional) Cambiar el subdominio "ag-web" de workers.dev en el panel de Cloudflare → Workers → Subdominio.

## Técnico (siguiente fase)
- [x] Revisión de datos personales antes de publicar el repositorio (M-011): autor reescrito y sin correo personal en el historial.
- [ ] Fase 5: incluir el aviso "Iniciativa independiente y no gubernamental" en cabecera y pie (M-012).
- [x] Fase 3: migraciones SQL de D1 escritas y probadas (44 pruebas + D1 local).
- [x] Fase 4 (parte local): monorepo, Astro + Cloudflare, D1 local, Vitest, comprobación de tipos, CI y Dependabot. Probado.
- [x] Fase 4 (parte remota): sesiones `gh`/`wrangler`, autor noreply, repositorio público, CI verde en GitHub, D1 staging/prod con migraciones, web de pruebas desplegada y comprobada.
- [ ] Gestionar las 5 propuestas de Dependabot abiertas (#1–#5): no fusionar #2 (TypeScript 7, rompe `astro check`) ni #4 (@types/node 26); las demás, según la política de 14 días.
- [ ] Cargar la legislatura XVI cuando el BOE publique la proclamación de electos (estado `hipotesis` hasta entonces).
- [ ] Localizar las URL oficiales de los programas electorales 2026 de PP y Vox.
- [ ] Lista definitiva de 10–15 indicadores del MVP con sus códigos de serie verificados.
- [ ] Investigar acceso a datos abiertos del Congreso (descargas directas) y Seguridad Social.
- [ ] Confirmar en Fase 13 las condiciones de la YouTube Data API sobre subtítulos.
