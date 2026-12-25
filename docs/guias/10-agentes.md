# Guía 10 · Los agentes de Revisando Promesas

Son tres ayudantes de Claude con un encargo fijo. **Ninguno puede aprobar, publicar ni tocar la web pública**: un programa se lo impide.
Lo dudoso lo decide siempre usted.

## Qué hace cada uno
| Ayudante | Qué hace | Cuándo trabaja |
|---|---|---|
| **El parte** (un programa, sin gasto propio) | Mira si hay algo nuevo: tareas de GitHub, estadísticas, alertas, noticias, plazos | Cada día |
| **Analista** (`audit-rp-analista`) | Abre las fuentes de lo nuevo y recomienda qué hacer | Solo si el parte encuentra algo nuevo |
| **Verificador** (`audit-rp-verificador`) | Busca errores en cada propuesta de evaluación antes de que le llegue a usted | Solo si hay una propuesta |
| **Director** (`audit-rp-director`) | Le da la visión de conjunto y tres prioridades | Cuando usted pregunte |

## Cada día
Hacia las **11:15**, si la aplicación de Claude está abierta, se ejecuta sola la tarea «Revisión diaria de Revisando Promesas».
Si estaba cerrada, se hace una vez al volver a abrirla. No tiene que hacer nada: el resultado queda guardado.

## Qué frases decir
Abra una sesión de Claude en la carpeta del proyecto y escriba:
- **«¿Qué falta?»**: le resume lo pendiente.
- **«Pregunta al audit-rp-director cómo vamos»**: prioridades y una decisión para usted.
- **«Pasa el audit-rp-analista a esto: …»**: analiza una noticia o una norma que usted haya visto.
- **«Que lo revise el audit-rp-verificador»**: busca fallos en una propuesta.

Los agentes sin `rp-` delante son los de sus canales de YouTube: no tienen nada que ver.

## Dónde ver los resultados
En la aplicación de Claude, menú **Scheduled** (programadas) › «Revisión diaria de Revisando Promesas». Los informes completos están en
la carpeta del proyecto, en `.agentes\informes`. No se suben a Internet.

## Cómo pausarla
Diga a Claude **«Pausa la revisión diaria de Revisando Promesas»** o apague su interruptor en **Scheduled**. Para volver a activarla,
igual. Los programas de GitHub siguen funcionando aunque la pause.

## El aviso al terminar
La aplicación muestra un aviso de Windows, con sonido, cuando termina una sesión. Es un ajuste general suyo y también afecta a la revisión
diaria. Si le molesta mientras juega: **Settings › Notifications**, y apague el aviso de tarea terminada (afecta a todas las sesiones).

## Si algo falla
- **La tarea se queda esperando un permiso:** ábrala y pulse permitir una vez; lo recuerda para los días siguientes.
- **Dice que no ha podido leer algo:** suele ser la conexión. Mañana lo vuelve a mirar y no se pierde nada.
- **Lo dice varios días seguidos:** escriba a Claude «La revisión diaria no puede leer los datos».
