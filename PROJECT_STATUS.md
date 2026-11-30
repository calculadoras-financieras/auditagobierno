# Estado del proyecto

**Última actualización:** 30-11-2026
**Fase actual:** Fase 11 (gráficas e históricos) completada, probada y publicada en la web de pruebas — **pendiente de validación del propietario**.

## Terminado y probado
- **Fases 0–4** — Entorno, especificaciones, metodología, arquitectura, base de datos y aplicación en Cloudflare.
- **Fase 9** — Conectores INE, Eurostat y BOE.
- **Fase 10** — Motor de indicadores: 6 fichas aprobadas, 422 observaciones oficiales en la base de pruebas, motor de evaluación determinista.
- **Fase 11** — Gráficas e históricos:
  - https://auditagobierno-staging.ag-web.workers.dev/indicadores y una página por indicador.
  - Gráficas accesibles (SVG del servidor, versión móvil, tabla de datos, recuadro de lectura con teclado), colores validados para daltonismo.
  - Comparaciones INE↔Eurostat (paro e inflación) con su explicación.
  - Aviso de causalidad en todas las páginas de indicadores; marcador del Gobierno solo con fecha oficial verificada.
  - 110 pruebas automáticas superadas; comprobado en escritorio y móvil.

## Parcial
- Diseño visual provisional (Fase 5 pendiente): la web es sobria pero aún sin identidad visual propia.
- Captura de datos manual hasta la Fase 16.
- Sin compromisos todavía (Fases 7–8), por lo que no hay objetivos políticos que dibujar en las gráficas.

## No hecho
- Fases 5–8, 12–19. Producción sin desplegar (base vacía en la migración 0007).

## Avisos
- Los textos de comparación INE/Eurostat se añadieron a las fichas después de su aprobación (no forman parte de los campos protegidos de la ficha); conviene que el propietario los revise.
- Cambios de la Fase 11 aún no guardados en Git ni subidos a GitHub.
- 5 propuestas de Dependabot abiertas: no fusionar #2 (TypeScript 7) ni #4 (@types/node 26).
