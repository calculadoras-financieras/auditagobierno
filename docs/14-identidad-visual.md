# 14 · Identidad visual y diseño de la web (Fase 5)

Decidido por el propietario el 01-12-2026 a partir de tres propuestas (editorial, analítica, periódico).

## Principios
- **Muy gráfica y de un vistazo**: paneles con dibujo del tema, minigráfica oficial y estado; poco texto en los paneles; la explicación completa dentro de cada ficha.
- **Modo oscuro por defecto** y botón «Modo claro» (la elección se guarda solo en el navegador de cada persona; sin JavaScript se ve en oscuro).
- **Letra**: títulos de página en serif (Georgia, ya instalada en los ordenadores); cifras (en negrita) y texto en la letra del sistema. Sin fuentes externas, por privacidad.
- **Neutralidad**: ningún color de partido como identidad; acento gris pizarra (`#a9bfd4` en oscuro, `#34495e` en claro). Las siglas de los partidos aparecen en etiquetas iguales para todos, sin color.
- Sin escudos ni aspecto institucional; aviso de independencia en la cabecera y en el pie (M-012).

## Piezas
| Pieza | Archivo | Qué hace |
|---|---|---|
| Colores y estilos base | `apps/web/src/styles/theme.css` | Variables de los dos modos (texto, paneles, gráficas, estados) |
| Cambio de modo | `components/ThemeInit.astro`, `components/ThemeToggle.astro` | Aplica el modo guardado antes de pintar; botón accesible |
| Dibujos por área | `lib/illustrations.ts`, `components/Illustration.astro` | 26 dibujos de línea propios (uno por área); sin personas, lugares reales ni símbolos |
| Estados | `lib/status-style.ts`, `components/StatusBadge.astro`, `components/StatusBar.astro` | Icono propio + texto + color; barra de reparto con leyenda |
| Minigráficas | `lib/sparkline.ts`, `lib/panels.ts` | Últimos 5 años de la serie oficial; el valor y el periodo siempre en texto |
| Paneles | `components/CommitmentCard.astro`, `components/IndicatorCard.astro` | Panel de compromiso y de indicador |
| Portada | `pages/index.astro`, `lib/portada.ts`, `data/portada/` | Estado global, «Lo que más preocupa» (CIS), todos los temas, indicadores |

## Vista sencilla e imágenes para compartir (23-12-2026)
| Pieza | Archivo | Qué hace |
|---|---|---|
| Palabras sencillas y color de banda | `lib/simple-status.ts` | «Cumplida», «En marcha», «Por empezar»…; solo presentación, los estados oficiales no cambian |
| Muro y marcador | `components/Wall.astro`, `Scoreboard.astro`, `StatusTiles.astro`, `StatusBand.astro` | Un cuadrado por promesa; cuatro cifras grandes; banda de estado |
| Pasos hasta el Gobierno | `components/Steps.astro` | Antes: elecciones → toma de posesión. Después: día N de Gobierno (sustituye al reloj) |
| Imágenes | `lib/share-card.ts` (dibujo), `lib/share-data.ts` (datos), `pages/tarjeta/` | SVG de 1080×1080 o 1200×630 hecho con lo publicado |
| Botón y ventana | `components/ShareButton.astro`, `ShareDialog.astro` | El navegador crea el PNG; sin programas de las redes sociales |
| Vista previa de enlaces | `public/og/`, `scripts/og-images.ts`, `lib/og.ts` | Una imagen por partido y estado |

- Las cuatro cifras (cumplidas, en marcha, sin avances, incumplidas) salen siempre, aunque sean 0. El resto va debajo.
- Datos de la portada (`KEY_INDICATORS` en `lib/overview.ts`), lista fija: precio de la vivienda, IPC, paro, lista de espera quirúrgica, salario medio y deuda pública. Las flechas indican sube o baja, sin color de «bueno» o «malo».
- «Promesas con fecha o cifra» (M-042): tres de cada partido, alternadas, con la regla fija de `lib/figures.ts`: el texto lleva un plazo o una cantidad (no edades ni cifras de contexto); primero los plazos más cortos y después las cantidades, por código; una por tema en cada partido. No se eligen a mano.

## Estados de cumplimiento
El color nunca va solo: siempre icono (círculo con signo) y nombre del estado. Contraste comprobado por las pruebas
automáticas (`apps/web/test/design.test.ts`): texto ≥ 4,5:1 e iconos ≥ 3:1 en los dos modos.

## «Lo que más preocupa» (barómetro del CIS)
- Un fichero por barómetro en `data/portada/cis-AAAA-MM.json` (formato 2; el historial queda en Git).
- Todas las áreas con compromisos, ordenadas por la cifra «problema de España» (pregunta 6R del barómetro). Cada bloque
  muestra dos barras (6R y «le afecta personalmente», 7R), una gráfica por edad de la 7R con **escala común** para todas las
  áreas (comparables entre sí, sin exagerar las cifras pequeñas) y los compromisos del área.
- Una sola categoría del CIS por área, sin sumar categorías (las respuestas se solapan); relación aprobada (M-017).
- Las cifras se extraen del texto de los PDF oficiales (columna TOTAL), se comprueban entre los dos documentos y llevan la
  huella SHA-256 de cada documento. **Solo se publican con aprobación humana**; sin aprobar, solo se ven en desarrollo.
- Actualización: cada mes, al publicar el CIS su barómetro, se prepara un fichero nuevo y el propietario lo aprueba.
- Uso de los datos del CIS: reutilización libre citando «Fuente: Centro de Investigaciones Sociológicas» y la fecha
  (condiciones de reutilización del CIS, Ley 37/2007).

## Pendiente
- Fotos con licencia libre (decisión «dibujos ahora, fotos después»): se valorarán tema a tema con aprobación del propietario.
