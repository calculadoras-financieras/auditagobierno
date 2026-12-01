# 15 · Buscador de candidatos a compromiso (Fase 13, solo reglas)

Decisión del propietario (M-018, 01-12-2026): empezar **solo con reglas, sin inteligencia artificial y sin coste**.
Lo que encuentra el buscador son **candidatos**: nunca se publican; una persona los revisa uno a uno (Fase 14).

## Cómo funciona
Código: `packages/commitments/src/candidates.ts` · script: `npm run candidates -w @ag/commitments -- --text <texto> --party <pp|vox>`.

1. **Texto por páginas**: se usa el texto extraído del PDF oficial (pdftotext, un salto de página por página). La página es
   la del PDF (en los programas de 2026 coincide con la impresa).
2. **Fragmentos**: medidas numeradas («30 TÍTULO…» en el PP; «9. Texto…» en VOX), viñetas («•») o párrafos.
3. **Frases** y **clasificación** con reglas fijas (metodología §2 y M-014):

| Regla | Tipo | Puntuación base |
|---|---|---|
| Verbo en futuro de compromiso («aprobaremos», «se garantizará», «nos comprometemos a», «vamos a…») | Promesa explícita | 0,60 |
| El mismo verbo con condición («si…», «siempre que…») | Compromiso condicionado | 0,60 |
| Verbo genérico poco verificable («reforzaremos», «mejoraremos», «agilizaremos»…) | Promesa explícita | 0,45 |
| Medida en sustantivo al empezar la frase («Derogación de…», «Prohibición de…», «Plan nacional…») | Promesa explícita | 0,45 |
| Medida en infinitivo («Recuperar…», «Derogar…») | Promesa explícita | 0,40 |
| Medida sin verbo con cifra o plazo, que no sea una descripción («Cuota de cero euros…») | Promesa explícita | 0,35 |
| Verbos de intención («impulsaremos», «estudiaremos», «promoveremos», «Fomento de…») | Intención (**no es compromiso**) | 0,30 |
| Descripciones y opiniones | No es candidato | — |

   La puntuación sube si la frase tiene cifra (+0,15), plazo (+0,10) o una norma (+0,10). Es una puntuación de las reglas,
   **no una probabilidad**; sirve para ordenar la revisión.
4. **Datos extraídos** (literales): objetivo cuantitativo, plazo, condición y área probable por palabras clave.
5. **Posibles duplicados**: se compara con las citas de los compromisos ya registrados **del mismo partido** (nunca de otro).

Los resultados se guardan en `data/raw/candidatos/` (fuera de Git: contienen muchas frases del documento; derechos de autor).

## Resultado con los programas de 2026 (01-12-2026)
| | PP | VOX |
|---|---|---|
| Frases candidatas | 733 | 201 |
| Compromisos posibles / intenciones | 661 / 72 | 155 / 46 |
| Medidas numeradas con candidatos | 231 | 87 |
| Compromisos ya registrados reconocidos | 10 de 11 | 11 de 11 |

El que no reconoce (PP-FIS-0003) está redactado en tercera persona («Quien cobre el salario mínimo no pagará IRPF»); la
medida sí aparece por otras frases de la misma medida.

## Limitaciones conocidas
- Frases en tercera persona del futuro («no pagará», «subirá») no se detectan solas (darían demasiado ruido).
- Una frase cortada por un salto de página puede quedar incompleta.
- El área es orientativa; la decide la persona que revisa.

## Siguiente paso (Fase 14)
Cargar los candidatos en la tabla `candidates` (estado «pendiente») y revisarlos en el panel, agrupados por medida y
ordenados por área y puntuación. Lo aceptado se prepara como ficha de compromiso en `data/` (lote 2) y sigue el flujo
normal de verificación y aprobación.
