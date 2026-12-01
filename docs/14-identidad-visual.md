# 14 · Identidad visual y diseño de la web (Fase 5)

Decidido por el propietario el 01-12-2026 a partir de tres propuestas (editorial, analítica, periódico).

## Principios
- **Muy gráfica y de un vistazo**: paneles con dibujo del tema, minigráfica oficial y estado; poco texto en los paneles; la explicación completa dentro de cada ficha.
- **Modo oscuro por defecto** y botón «Modo claro» (la elección se guarda solo en el navegador de cada persona; sin JavaScript se ve en oscuro).
- **Letra**: títulos y cifras en serif (Georgia, ya instalada en los ordenadores); texto en la letra del sistema. Sin fuentes externas, por privacidad.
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

## Estados de cumplimiento
El color nunca va solo: siempre icono (círculo con signo) y nombre del estado. Contraste comprobado por las pruebas
automáticas (`apps/web/test/design.test.ts`): texto ≥ 4,5:1 e iconos ≥ 3:1 en los dos modos.

## «Lo que más preocupa» (barómetro del CIS)
- Un fichero por barómetro en `data/portada/cis-AAAA-MM.json` (nunca se sobrescribe; queda el historial en Git).
- Cifras copiadas de la nota oficial del CIS, con estudio, trabajo de campo, fecha de publicación, enlace y fecha de consulta.
- **Solo se publica con aprobación humana** (`aprobado_por`, `aprobado_el`). Sin aprobar, el bloque solo se ve en el ordenador
  de desarrollo, marcado «Pendiente de aprobación»; en la web de pruebas y en la pública no aparece.
- La relación entre cada problema del CIS y las áreas de compromisos es un criterio propio explicado en `/metodologia#portada`.
- Actualización: cada mes, al publicar el CIS su barómetro, se añade un fichero nuevo y el propietario lo aprueba.
- Uso de los datos del CIS: reutilización libre citando «Fuente: Centro de Investigaciones Sociológicas» y la fecha
  (condiciones de reutilización del CIS, Ley 37/2007).

## Pendiente
- Fotos con licencia libre (decisión «dibujos ahora, fotos después»): se valorarán tema a tema con aprobación del propietario.
