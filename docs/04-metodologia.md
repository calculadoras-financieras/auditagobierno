# 04 · Metodología (v0.2)

> Estado: **aprobada por el propietario el 30-11-2026** (ver `DECISIONS.md`). Queda pendiente para una versión futura la cuestión de la "probabilidad de cumplimiento" (§4.1).

## 1. ¿Qué es un compromiso?

Un **compromiso** es una declaración pública atribuible a un partido o a un representante autorizado de un partido en la que se afirma que **se realizará una acción concreta o se alcanzará un resultado verificable**, normalmente si ese partido gobierna.

Para registrarse debe cumplir **las tres condiciones**:
1. **Atribuible**: autor identificado (partido o persona con cargo/portavocía) y evidencia original accesible.
2. **Futuro y comprometido**: verbo de compromiso ("haremos", "aprobaremos", "bajaremos", "nos comprometemos") o inclusión en un programa electoral / acuerdo de coalición / programa de gobierno.
3. **Verificable**: es posible, al menos en teoría, comprobar si se ha cumplido (acción, norma, cifra, institución, plazo).

## 2. Tipos de declaración (clasificación obligatoria de cada fragmento)

| Tipo | ¿Se registra como compromiso? | Ejemplo genérico |
|---|---|---|
| Promesa explícita | ✅ Sí | "Aprobaremos una ley de X en el primer año." |
| Compromiso condicionado | ✅ Sí, con la condición registrada y evaluada | "Si gobernamos con mayoría, derogaremos X." |
| Objetivo general | ⚠️ Solo como compromiso **cualitativo** si es verificable; si no, se descarta | "Reduciremos el paro." (sin cifra ni plazo) |
| Intención política | ❌ No (se puede guardar como contexto) | "Nos gustaría que…", "Estudiaremos…" |
| Opinión | ❌ No | "La ley X es un error." |
| Declaración descriptiva | ❌ No | "El paro ha subido." |
| Propuesta de un tercero | ❌ No (salvo que el partido la asuma expresamente) | Medida que propone otro partido o un periodista |
| Pregunta de un entrevistador | ❌ No; la respuesta se analiza aparte | — |

Regla de prudencia: **ante la duda, no se convierte en compromiso**. "Estudiar", "impulsar", "apostar por" no equivalen a "aprobar" o "conseguir".

## 3. Atribución

| Origen | Código | Regla |
|---|---|---|
| Compromiso individual del PP | A | Solo si consta en evidencia del PP o de un representante del PP. |
| Compromiso individual de Vox | B | Ídem para Vox. **Nunca se atribuye a un partido lo que dijo el otro.** |
| Compromiso compartido | C | Ambos partidos lo prometieron por separado, con evidencias propias de cada uno. La equivalencia la confirma un revisor. |
| Acuerdo de coalición | D | Consta en un documento firmado por ambos. |
| Medida posterior del Gobierno | E | Anunciada por el Gobierno ya constituido (Consejo de Ministros, BOE…). |
| Resultado general de España | F | Indicadores sin atribución política directa. Se muestran como contexto. |

**Responsabilidad electoral vs. ejecutiva.** Un partido tiene responsabilidad *electoral* sobre lo que prometió; la responsabilidad *ejecutiva* depende de qué ministerio y qué administración tenga la competencia. Ejemplo: si una competencia es autonómica, el Gobierno central puede no tener capacidad de cumplirla; se indicará "competencia compartida/autonómica".

**Portavocía.** Se consideran representantes del partido: presidente/a, secretario/a general, portavoces oficiales, candidatos/as en listas en campaña, y miembros del Gobierno. **Cargos territoriales** (decidido 30-11-2026, M-006): las declaraciones de cargos autonómicos o municipales sobre política nacional se registran marcadas como "cargo territorial"; sirven de apoyo, pero no crean por sí solas un compromiso nacional del partido.

## 4. Tipos de compromiso y cómo se miden

| Tipo | Ejemplo | Cómo se evalúa | Fuente de verificación |
|---|---|---|---|
| A. Legislativo | Aprobar/derogar una ley | Hitos: proyecto en Consejo de Ministros → registro en Congreso → aprobación → publicación en BOE → entrada en vigor | BOE, Congreso |
| B. Cuantitativo | Construir N viviendas | Fórmula: (actual − inicial) / (objetivo − inicial) | Estadística oficial |
| C. Cualitativo | Crear una agencia, cambiar un modelo | Criterios de cumplimiento definidos **antes** de evaluar | BOE, documentos oficiales |
| D. Presupuestario | Subir una partida X % | Comparación de créditos iniciales y **ejecución** (IGAE) | Presupuestos, IGAE |
| E. Administrativo | Reducir trámites, plazos | Indicador de gestión si existe; si no, "No evaluable" | Ministerio competente |
| F. Institucional | Reformar un órgano | Hitos normativos y de nombramiento | BOE |

### 4.1 Reglas para porcentajes (compromisos cuantitativos)
- Solo se calcula si existen **valor inicial, objetivo, valor actual, unidad, fecha de referencia y fuente** del mismo organismo y metodología.
- Si el objetivo es una dirección sin cifra ("bajar el paro"), **no hay porcentaje**: se muestra la evolución del indicador y el estado cualitativo.
- Si el organismo cambia la metodología o la base, se aplica el enlace oficial si existe; si no, se indica la ruptura de serie y se suspende el cálculo.
- **Trayectoria de referencia lineal**: valor que tendría que observarse hoy si el avance fuese constante hasta el plazo. Se etiqueta "Referencia lineal (no es una predicción)".
- No se publicarán "probabilidades de cumplimiento" en el MVP (M-008). Se podrá reconsiderar en una versión posterior, con nueva aprobación del propietario.

## 5. Estados de cumplimiento

| Estado | Definición pública |
|---|---|
| **Cumplido** | La acción comprometida se ha realizado o el objetivo se ha alcanzado dentro del plazo, según la metodología aprobada y con evidencia oficial. |
| **Parcialmente cumplido** | Se ha realizado una parte sustancial y verificable, pero no la totalidad (la metodología define qué es "parte sustancial"). |
| **En ejecución** | Hay pasos oficiales acreditados (p. ej. proyecto de ley registrado) y el plazo no ha vencido. |
| **Sin avances acreditados** | No consta ninguna actuación oficial verificable; el plazo no ha vencido. *No significa incumplido.* |
| **Incumplido** | El plazo ha vencido sin cumplimiento, o se ha adoptado una decisión contraria explícita. |
| **No evaluable** | No existe un dato o criterio que permita evaluarlo de forma rigurosa. Se explica el motivo. |
| **Suspendido o retirado** | El partido o el Gobierno ha anunciado expresamente que no lo hará (con evidencia). |
| **Modificado** | El compromiso se ha reformulado oficialmente (se enlaza la versión original y la nueva; ambas siguen visibles). |

Estado inicial de todo compromiso aprobado: **"Sin avances acreditados"** o **"No evaluable"**, nunca "Incumplido" ni 0 %.

Compromisos **sin plazo** (decidido 30-11-2026, M-005): se evalúan respecto al final de la legislatura. Durante el mandato pueden estar "En ejecución" o "Sin avances acreditados", pero solo pueden pasar a "Incumplido" cuando la legislatura termina.

**«Inmediato» o «al inicio de la legislatura»** (decidido 24-12-2026, M-043): cuando el programa usa esas palabras sin dar una fecha, se mide como **el primer año desde la toma de posesión**, igual para todos los partidos. Si se hace después, «Parcialmente cumplido»; si termina la legislatura sin hacerse, «Incumplido». Es un criterio propio: la ficha lo dice y no muestra cuenta atrás. «Con urgencia» o «plan urgente» indican prioridad, no un momento, y no entran en esta regla. En una promesa compartida, el plazo que dio solo un partido se rotula «Solo PP» o «Solo Vox».

## 6. Verificación de una declaración

1. Localizar la **fuente original** (vídeo completo, documento, diario de sesiones), no un recorte.
2. Registrar fecha, lugar, autor, contexto y minuto exacto si se ha visto el vídeo.
3. Comprobar que el texto literal coincide con la fuente. Si solo hay una noticia de prensa, el estado es "pendiente de fuente primaria" y **no se publica** salvo aprobación expresa del editor con la nota "Fuente secundaria".
4. Calcular huella (SHA-256) del documento descargado y archivar copia cuando la licencia lo permita.
5. Un revisor humano confirma; un editor aprueba la publicación.

## 7. Indicadores

- **Selección**: se prioriza el organismo productor oficial (INE, Eurostat, BdE, Seguridad Social, IGAE…), con definición publicada y calendario de publicación.
- **Discrepancias INE vs. Eurostat**: se muestran ambas cifras, con su definición; no se elige una como "correcta". Ejemplo típico: la tasa de paro de la EPA (INE, trimestral) y la de Eurostat (mensual, armonizada y desestacionalizada) pueden diferir por estimación mensual y ajuste estacional.
- **Antes / después**: la línea vertical de inicio de Gobierno usa la fecha de toma de posesión oficial (BOE).
- **Causalidad**: cada gráfica incluye el aviso "La evolución de un indicador no demuestra por sí sola que el Gobierno sea responsable del resultado".

## 8. Errores y correcciones

- Todo error publicado se corrige **visiblemente**: la ficha muestra "Corregido el [fecha]" con enlace al historial.
- Página pública de correcciones con: fecha, qué decía, qué dice ahora, motivo.
- Nunca se elimina información publicada; se archiva y se explica.

## 9. Uso de IA

- La IA **solo propone** candidatos y clasificaciones; nunca publica ni evalúa cumplimiento.
- Los cálculos estadísticos se hacen con **código determinista**, no con IA.
- Cada candidato generado por IA indica el modelo usado y el fragmento original del que se extrajo.

## 10. Escenario político de trabajo (a 30-11-2026)

| Dato | Estado |
|---|---|
| Elecciones generales | Convocadas para el **29-11-2026** por el Real Decreto 806/2026, de 5 de octubre (BOE-A-2026-20742, comprobado el 02-12-2026). Resultados oficiales **pendientes** (Junta Electoral Central). |
| Resultado PP + Vox | Medios informan de mayoría absoluta conjunta, pero **con cifras de escaños que no coinciden entre medios**. No se usará ninguna cifra hasta su publicación oficial. |
| Constitución de las Cortes | Fijada para el **23-12-2026** a las 10:00 (art. 5 del mismo real decreto). |
| Investidura / toma de posesión / composición del Gobierno | No ocurridas. **Hipótesis de trabajo**: Gobierno PP (principal) + Vox (socio). |
| Acuerdo de coalición | No existe evidencia. |

El sistema almacenará estas fechas con estado `hipótesis` hasta que se publiquen en el BOE.

### 10.1 Reloj de la legislatura, plazos y ritmo (aprobado por el propietario el 02-12-2026, M-031)
- Cada fecha de la legislatura (convocatoria, elecciones, constitución de las Cortes, investidura, toma de posesión, disolución) se guarda como **hito** con su propia fuente oficial y aprobación humana. Anotar de nuevo un hito crea un registro nuevo que sustituye al anterior; nada se modifica ni se borra. El propietario anota los hitos en el panel (Legislatura); la toma de posesión y la disolución deben enlazar al BOE.
- **Cuenta del mandato**: empieza el **día de la toma de posesión** del Gobierno (ese día es el día 1). Hasta entonces figura como «pendiente». El final de la legislatura es el que fija la Constitución: cuatro años después de las elecciones (art. 68.4), salvo disolución anticipada.
- **Gobierno**: «sin formar» hasta que la toma de posesión se anota con su fuente del BOE. Mientras tanto sigue en funciones el Gobierno saliente (art. 101.2 de la Constitución).
- **Plazos de los compromisos**: cuentan desde el día de la toma de posesión. «N días» vence N días naturales después; «N meses» vence el mismo día N meses después (o el último día del mes si ese día no existe). Un plazo con fecha fija vence ese día. Interpretaciones aprobadas: «antes de 2029» = hasta el 31-12-2028; «hasta 2030» = hasta el 31-12-2030. Un plazo vencido **no cambia el estado automáticamente**: una persona lo revisa con las fuentes oficiales.
- **Barra de ritmo** (§4.1): se suma el indicador desde el **día de la toma de posesión**. Como los datos son mensuales, el mes de la toma cuenta en proporción a los días que quedan de ese mes (cálculo determinista, indicado en la ficha). La referencia lineal es la parte de la meta que correspondería al último mes publicado si el ritmo fuese constante desde la toma de posesión hasta el final de la legislatura; no es una predicción. Antes de la toma de posesión se muestran solo la meta y, como contexto, los últimos 12 meses completos publicados.

## 11. Limitaciones conocidas (se publicarán)

- La plataforma **no puede garantizar exhaustividad**: no todo el material audiovisual tiene transcripción accesible legalmente.
- Algunos organismos bloquean el acceso automático; se documenta en el registro de cobertura.
- Muchas estadísticas se publican con meses de retraso y se revisan después.
- Los indicadores generales dependen de factores externos (economía internacional, ciclo, comunidades autónomas).

## 12. Metodología propia de cada compromiso y vigilancia automática (01-12-2026)

- Cada compromiso tiene una metodología versionada (`data/metodologias/`) aprobada antes de evaluar: periodo (desde la toma de posesión publicada en el BOE), fuentes, normas afectadas con su identificador del BOE, pasos, fórmula y qué significa cada estado. Las del lote 1 se aprobaron el 01-12-2026 (M-015).
- La vigilancia automática del BOE (diaria) y de derogaciones (mensual) solo genera **alertas** con un estado sugerido; una persona decide. Nunca se evalúa ni publica de forma automática.
- La versión pública y en lenguaje claro de esta metodología está en la página `/metodologia` de la web.

## 13. Flujo de evaluación (02-12-2026, T-057)

1. **Propuesta.** Claude (o un editor) prepara una propuesta en `data/evaluaciones/<CÓDIGO>/<id>.json`: estado, explicación en lenguaje claro, fecha de los hechos y **pruebas oficiales** (BOE, Consejo de Ministros, Cortes, estadística oficial; una noticia no basta). Se carga sin aprobar con `npm run evaluations-load -w @ag/commitments -- --target … --write`.
2. **Revisión humana.** En el panel › **Evaluaciones** la propuesta aparece junto al **criterio que fijó su metodología** para ese estado. La persona la **aprueba** (se aprueban también sus pruebas) o la **rechaza** con motivo. Mientras haya propuestas pendientes, el panel muestra una tarea.
3. **Reglas que impone la base de datos** (migraciones 0005 y 0022): no se evalúa sin metodología aprobada y vigente; ningún estado distinto de «no evaluable» antes de la toma de posesión anotada; los estados que afirman algo necesitan al menos una prueba aprobada («sin avances acreditados» y «no evaluable» no); no se aprueba lo rechazado ni se rechaza lo aprobado; nada se modifica ni se borra.
4. **Publicación.** Al aprobarse, la promesa cambia de estado en la web y su ficha muestra el **historial de evaluaciones** con sus pruebas.

