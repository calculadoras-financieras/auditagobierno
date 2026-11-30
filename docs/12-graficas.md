# 12 · Gráficas e históricos (Fase 11)

## Páginas públicas
| Ruta | Contenido |
|---|---|
| `/indicadores` | Indicadores publicados agrupados por área, con su último dato, periodo y estado (provisional/avance). Aviso de causalidad. |
| `/indicadores/{id}` | Qué mide · último dato (estado y fecha de captura) · gráfica con periodos (desde 2018, 5 años, 2 años) · aviso de causalidad · comparación con otro organismo cuando mide lo mismo · ficha metodológica (fuente, metodología, revisiones, fecha de aprobación) · tabla de datos. |

## Diseño de las gráficas (`apps/web/src/lib/chart.ts`, `components/LineChart.astro`)
- **SVG generado en el servidor**: se ve sin JavaScript y sin librerías externas (decisión T-029).
- Línea de 2 px, rejilla de 1 px, un solo eje Y con marcas "limpias" que siempre contienen todos los datos.
- Solo se rotula el **último valor**; si dos rótulos finales chocarían, se omiten (la leyenda, el recuadro y la tabla dan los valores).
- **Datos provisionales o adelantados**: punto hueco, explicado bajo la gráfica y en la tabla.
- Un periodo sin dato **corta la línea**: no se interpola.
- **Colores por organismo, no por partido**: serie 1 azul `#2a78d6` / `#3987e5` (oscuro), serie 2 naranja `#eb6834` / `#d95926`. Validados con el script de la guía de visualización (daltonismo y contraste) en modo claro y oscuro: todo PASA.
- **Leyenda** solo con dos o más series; los textos nunca llevan el color de la serie.
- **Recuadro de lectura** (ratón, dedo o teclado con flechas): muestra todas las series en esa fecha; con frecuencias distintas (EPA trimestral / Eurostat mensual) enseña el dato del periodo que cubre la fecha.
- **Tabla de datos** desplegable: una fila por fecha exacta, sin repetir ni inventar valores.
- **Dos versiones** (ancha y estrecha) para que en el móvil los textos sean legibles; sin desplazamiento horizontal.
- **Inicio del Gobierno**: la línea vertical solo aparece con una legislatura **verificada** en la base de datos (fuente BOE). Mientras tanto, se explica que se marcará cuando sea oficial.

## Comparaciones entre organismos
Se guardan en `indicator_relations` desde el catálogo (`comparesWith`) y solo se dibujan juntas si la unidad coincide (un único eje):
- Tasa de paro EPA (INE) ↔ Tasa de paro mensual (Eurostat).
- IPC (INE) ↔ IPCA (Eurostat).
El texto que explica cada diferencia figura en `docs/fichas/indicadores.md`.

## Comprobado (30-11-2026)
- 110 pruebas automáticas (9 de la gráfica: formato español, marcas del eje, cortes, provisionales, rótulos que chocan, frecuencias mixtas, escapado de textos, marcador del Gobierno).
- En el navegador: escritorio y móvil (375 px), modo oscuro, recuadro de lectura con dos series.
- Web de pruebas desplegada: `/indicadores` y las 6 fichas responden; un id inexistente devuelve 404.
