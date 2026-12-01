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

## Fase 14: bandeja de revisión (`/admin/candidatos`)
- Carga: `npm run candidates-load -w @ag/commitments -- --target local|staging --file data/raw/candidatos/pp.candidatos.json --evidence pp-programa-generales-2026`
  (solo candidatos generados por reglas y con evidencia aprobada; repetir la carga no duplica).
- Migración 0013: documento, página y medida de cada candidato; la cita no se edita; revisa un usuario activo; rechazar
  exige motivo; una revisión es definitiva; los candidatos no se borran.
- La pantalla agrupa por medida, ordena las áreas como el barómetro del CIS (M-017) y enlaza a la página exacta del PDF.
  Acciones: aceptar, rechazar (con motivo) y duplicado. Todo queda en el historial. La tecla Intro no envía nada (T-050).
- **Limpieza de duplicados (M-020, migración 0014)**: se revisa por MEDIDA. Todas las frases de una medida numerada van en una
  tarjeta (el título en mayúsculas es la frase principal); al aceptar se registra una sola medida y las demás frases quedan
  como declaraciones adicionales (`duplicate_of_candidate`). La misma promesa en otra medida o página del mismo partido se
  detecta al cargar con una regla estricta (`sameRepeatedPromise`: ≥ 5 palabras significativas, ≥ 50 % en común y ≥ 80 % de
  la frase corta contenida; cifras compatibles) y se puede separar. Si coincide con un compromiso registrado, se guarda como
  otra declaración de ese compromiso. Las frases sueltas (introducciones y resúmenes) van al final.
- Lo aceptado **no se publica**: se prepara como ficha de compromiso en `data/` (lote 2), con la cita comprobada contra el
  PDF, y sigue el flujo normal de verificación y aprobación.

## Preselección del asistente y publicación por lotes (M-025, M-026)

Decisión del propietario (01-12-2026): el asistente prepara las promesas claras y el propietario las publica por lotes;
a él solo le quedan las dudosas. La regla 3 se mantiene: **la aprobación y la publicación siempre las registra una persona**.

1. El asistente lee las frases de un área y escribe un lote en `data/preseleccion/lote-NN-<área>.json`:
   - `fichas`: cada promesa clara, con su texto neutral, tipo, objetivo y criterios de evaluación. Las frases se indican
     por partido, página y comienzo; el script copia la cita **literal** de la frase extraída (nunca se escribe a mano).
     `tambien` = otras frases de la misma promesa (p. ej., el título); `contexto` = frases vagas del mismo tema (M-026).
   - `existentes`: frases de promesas ya publicadas (el propietario las confirma con un clic).
   - `dudosas` (con su motivo) y `vagas` (sin objetivo comprobable, se propone descartarlas, con motivo).
2. `npm run prepare-batch -w @ag/commitments -- --lote <archivo> --write` crea las fichas y metodologías en `data/` y
   el archivo `<lote>.triage.json`. Sin `--write` solo simula. Exige que cada frase coincida con una sola candidata.
3. `npm run sync` carga las fichas «en revisión» y `npm run triage-load -- --target … --file <lote>.triage.json`
   clasifica las frases pendientes (migración 0017: columnas `triage`, `triage_note`, `triage_commitment`; nada se
   revisa ni se publica; la clasificación no cambia tras la revisión humana).
4. Bandeja: pestañas «Dudosas», «Con ficha preparada», «Ya registradas (un clic)», «Vagas» y «Sin preseleccionar»;
   cada frase muestra su clasificación y el motivo.
5. Panel › Compromisos › **Lotes preparados**: por área, la lista de fichas y el botón «Publicar las N fichas». Cada
   ficha se aprueba y publica en su propia operación (con su metodología); sus frases quedan aceptadas (o como
   contexto) a nombre de quien publica. Solo se publican las fichas que se vieron en la lista y siguen en revisión.

En la ficha pública, las frases de contexto aparecen plegadas en «Otras declaraciones relacionadas», con el aviso de que
no forman parte del compromiso ni se evalúan.

### Criterio del propietario y citas del programa (M-027)

- **«Mi criterio»** (migración 0018): en cada medida de la bandeja, el propietario escribe instrucciones para el asistente. No
  revisa ni publica nada. El asistente las lee con `npm run criteria -w @ag/commitments -- --target staging` y rehace la propuesta.
- Frase abstracta → se busca la medida concreta (en la misma medida del programa) y la abstracta queda como contexto.
  Frase concreta → ficha con título claro. Las citas se recortan (`recorte`) para quitar títulos o números de página pegados.
- El buscador por reglas no detecta todas las frases: una ficha puede citar una frase del programa no detectada
  (`"programa": true`, con la frase completa); el script comprueba que está literalmente en esa página.
- Correcciones de citas ya publicadas: `data/correcciones/<fecha>.json` + `npm run apply-corrections` (solo tras la
  aprobación expresa del propietario; se registran como correcciones públicas a nombre de quien aprueba).

