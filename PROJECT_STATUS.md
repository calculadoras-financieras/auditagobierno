# Estado del proyecto

**Última actualización:** 26-12-2026
**Situación:** web de pruebas completa y funcionando (https://auditagobierno-staging.ag-web.workers.dev, protegida con Cloudflare Access). Falta la publicación abierta (Fase 18) y lo que depende de la toma de posesión del Gobierno.

## La web no dice quién aprueba (26-12-2026, M-045)
Desplegado en pruebas. 541 pruebas y tipos correctos. Comprobado en la web local (textos de las páginas y descargas); la de pruebas pide identificación y no se ha abierto. Los registros internos de quién aprobó no cambian.

## Vigilancia del Consejo de Ministros corregida (25-12-2026) — subida a GitHub
Subida el 25-12 a las 23:21; «Comprobaciones» en verde. La tarea diaria aún no se ha ejecutado con el lector nuevo (la última, el 25-12 por la tarde, fue anterior). 481 pruebas y tipos correctos.
Comparados el lector viejo y el nuevo, solo lectura, en las cuatro referencias desde el 29-11-2026 (1, 9, 15 y 21 de diciembre): la única norma perdida era el Real Decreto-ley 48/2026 (RTVE); también faltaba un acuerdo del día 9, que no genera alerta, y otro del 15 estaba mal clasificado. En 43 referencias de 2026, el nuevo lee 2.406 asuntos y el viejo 1.972, sin perder ninguno. En la base de pruebas hay ahora 4 alertas del Consejo de Ministros pendientes (antes 3), sin duplicados. Producción sin tocar.

## Agentes (25-12-2026, T-073 y M-044) — funcionando en el PC del propietario; web sin publicar
El parte (sin IA), tres agentes con bloqueo por programa y una tarea diaria a las 11:15 (`docs/18-agentes.md`, guía 10). 474 pruebas y tipos correctos; la web compila y el panel se ha abierto en local. Probado con agentes reales: bloqueo, los cuatro casos del verificador, el recorrido completo de lo pendiente en pruebas y la repetición sin novedades. **Sin probar con un caso real:** analista → verificador → carga de una evaluación (la base de datos no lo admite antes de la toma de posesión). El panel usa ahora reglas compartidas con el parte, sin cambios visibles; no se ha publicado ninguna versión. Producción sin tocar.

## Plazos de las promesas (24-12-2026, M-043) — publicado en pruebas (versión f95ee6b7)
9 metodologías v2, 15 rótulos de plazo corregidos y una cita añadida, aprobado por el propietario. 444 pruebas, tipos correctos, 711 citas literales comprobadas y 722 páginas y 540 descargas sin fallos. Mirado en local en móvil y ordenador, claro y oscuro; la cuenta atrás, sobre una copia desechable con una toma de posesión inventada (ya borrada). La web de pruebas no se ha mirado en pantalla (Access). Producción sin tocar.
En la base local (solo ahí), la metodología PP-VIV-0001 v2 no coincide con su archivo y `sync --target local` se detiene; en pruebas coincide.

## Portada: tres promesas de cada partido (24-12-2026, M-042) — publicado en pruebas (versión e9c39f44)
Corrige un desequilibrio: las seis tarjetas de «Promesas con fecha o cifra» eran del PP. Ahora salen tres de cada partido con una regla fija (`lib/figures.ts`), explicada en la metodología. Hoy Vox tiene exactamente tres promesas que la cumplen y el PP 29. 442 pruebas y tipos correctos; 722 páginas y 540 descargas sin fallos; mirado en local en ordenador (oscuro) y móvil (claro). La web de pruebas no se ha mirado en pantalla (está tras Access). Producción sin tocar.

## Portada de inicio de legislatura (24-12-2026, M-041) — publicado en pruebas
El marcador de cumplidas e incumplidas baja al final de la portada; arriba, promesas con fecha o cifra y lo que más preocupa. Mirado en local en ordenador y móvil, claro y oscuro. Pendiente del propietario: pedir que vuelva arriba cuando la legislatura avance.

## Publicación automática de lo claro (24-12-2026, M-040) — publicado en pruebas (versión facbbaca)
El propietario pide participar solo cuando sea imprescindible. Las cifras oficiales y las noticias de fuente oficial sin valoraciones se publican solas (firmadas «Publicación automática», migración 0026). Prensa, opiniones, metodologías y evaluaciones siguen necesitando una persona. 420 pruebas y tipos correctos.
En pruebas: publicadas 5 noticias (2 repetidas descartadas, 1 previsión de fecha pendiente) y las dos fichas de llegadas irregulares con sus datos. Van en la misma versión el cambio de nombre (M-038) y «El tiempo cuenta» (M-039). La web de pruebas no se ha mirado en pantalla tras publicar (está tras Access). Producción sin tocar.

## El tiempo cuenta (24-12-2026, M-039) — publicado en pruebas
«Pendiente» (con reloj de arena) en vez de «Sin avances», día de Gobierno en marcador, temas, fichas e imágenes para compartir, aviso en las metas de largo recorrido y explicación en la metodología. 419 pruebas y tipos correctos. Con Gobierno, probado sobre una copia desechable de la base (toma de posesión inventada, ya borrada).

## Cambio de nombre a Revisando Promesas (24-12-2026) — publicado en pruebas
Antes, AuditaGobierno (M-038). Cambiado en páginas, imágenes, logotipos, textos y descargas; pruebas: 413 correctas, tipos sin errores y recorrido de 722 páginas y 540 descargas sin restos del nombre anterior. Publicado en la web de pruebas y en GitHub el 24-12-2026; repasado después: 420 pruebas, 722 páginas y 540 descargas sin fallos ni restos del nombre anterior. Faltan el dominio y las redes (guía 09). Los nombres internos (repositorio, Cloudflare, carpeta) no cambian (T-070).

## Rediseño, imágenes para compartir, noticias y seguridad (24-12-2026) — publicado en pruebas (versión 545c4c5f) y en GitHub
**Terminado y probado en local:** vista sencilla de todas las páginas públicas; botón «Compartir» con imagen en promesas, partidos, temas, datos y noticias; noticias en la portada y en `/noticias`, con panel para publicarlas; correcciones de seguridad (docs/06).
Pruebas: 411 correctas, tipos sin errores, compilación correcta, `npm audit` 0; recorrido de la web compilada (722 páginas y 540 descargas) y del panel (400 pantallas y 1.916 formularios) sin problemas; contraste y ancho comprobados en 9 páginas en móvil, claro y oscuro.
**Parcial:** la búsqueda diaria de noticias funciona también desde GitHub (24-12: 14 leídas, 4 nuevas). Los avances en promesas no se detectan solos. El propietario ha comprobado que «Compartir» funciona (24-12).
**Publicado con autorización del propietario («Sí, publícalo»):** migración 0025, despliegue y 4 noticias cargadas como pendientes; las aprueba el propietario en el panel. Producción sigue sin tocar. Claves de recuperación fuera de la carpeta (comprobado) y verificación en dos pasos activada (según el propietario).

## Cifras en la web de pruebas (02-12-2026)
- 438 promesas publicadas (PP, VOX y compartidas), todas con cita literal, página del programa y metodología aprobada. 328 publicadas por delegación (M-028) siguen pendientes de la revisión del propietario (19 añadidas el 02-12-2026 tras repasar los programas completos).
- 51 estadísticas oficiales publicadas (INE, Eurostat, Seguridad Social, SEPE, Ministerio de Vivienda, Ministerio de Transportes, Ministerio de Sanidad), cada una con su control de actualización propio; las últimas, la pensión media (total y jubilación), el 02-12-2026.
- 47 enlaces entre promesas y estadísticas (el último, PP-VIV-0001 con los visados de obra nueva como contexto, el 02-12-2026).
- Frases candidatas del buscador: 0 sin clasificar; 3 dudosas esperan el criterio del propietario; 281 marcadas como vagas (no son promesas).

## Terminado y probado
- **Fases 0–12, 14, 15 y 16** (ver ROADMAP.md).
- **Reloj de la legislatura, plazos y barra de ritmo** (M-031): fechas oficiales del Real Decreto 806/2026; la cuenta del Gobierno, los plazos y la barra del millón de viviendas empiezan el día de la toma de posesión, que el propietario anota en el panel › Legislatura.
- **Sistema de evaluación** (T-057): propuestas con pruebas oficiales, panel › Evaluaciones (aprobar o rechazar), historial público en cada ficha. La base de datos impide evaluar antes de la toma de posesión y aprobar estados sin prueba.
- **Registro de actualización de datos** (panel › Datos, T-056) y **tareas periódicas del propietario** (panel › Tareas).
- **Pensión media** (Seguridad Social, T-060): lector .xlsx propio, histórico de 76 meses y actualización semanal automática del mes nuevo; dos fichas publicadas en pruebas y enlazadas a PP-PEN-0001 como contexto. Probado en local y comprobado en la base de pruebas. Pendiente de ver la primera ejecución desde GitHub (03-12-2026).
- **Fuentes semiautomáticas**: listas de espera (PDF del Ministerio de Sanidad, extracción verificada); llegadas irregulares (guía 06, a la espera de la descarga del propietario). Criminalidad: sin vía automática (Interior bloquea, T-061).
- Comprobaciones de GitHub en verde; aviso de seguridad de `ws` corregido (T-055). Las tareas programadas (datos diarios, copia de seguridad, comprobaciones mensuales) se ejecutan solas desde el 02-12-2026.

- **Auditoría integral de seguridad (02-12-2026)**: código, configuración y web compilada revisados; cinco fallos corregidos con sus pruebas (docs/06-seguridad.md). 355 pruebas; recorrido completo de la web compilada (627 páginas, 9 descargas) y del panel en local (400 pantallas, 1.921 formularios) sin problemas. Publicado en pruebas (versión b0cedcb8) y en GitHub con autorización del propietario.
- **Textos legales (02-12-2026)**: aviso legal y condiciones de uso, privacidad y cookies, primera capa en el buzón y pie con enlaces. Borrador a falta de los datos del titular, la licencia del código y la revisión profesional.

## 22-12-2026
- Proyecto recuperado en el PC nuevo. Datos de la web de pruebas al día; lector de afiliación arreglado y probado en vivo, subido a GitHub el 23-12; «Datos diarios» lanzada a mano: correcta. «Comprobaciones» falla por un aviso alto en `domutils`.
- Sesión de GitHub (`gh`) renovada el 23-12.
- Dependencias actualizadas en local (ver CHANGELOG).

## Parcial
- **Fase 13 (buscador automático)**: busca en los programas descargados y vigila cada día las referencias del Consejo de Ministros (alertas en el panel). Las webs de los partidos y del Congreso no se vigilan (bloqueos y trato desigual, T-058).
- **Fase 17 (seguridad y pruebas)**: completada salvo el recorrido del panel con la sesión del propietario en la web de pruebas (cabeceras, CSP, recorrido completo, auditoría de 710 citas, prueba de carga sin errores, optimización T-059).
- **Fase 19 (mantenimiento)**: hecha; falta que el propietario active el aviso por correo de GitHub (guía 07).
- **Visados de obra nueva (construcción)**: columnas confirmadas (02-12-2026), ficha y conector hechos, 104 meses probados en local (2024 = 127.721, igual que la cifra oficial). Aprobada por el propietario y publicada en pruebas el 02-12-2026.

## Preparación de la Fase 18
- **Plan de lanzamiento a coste cero y kit de marca (02-12-2026, propuestos):** `docs/16-plan-lanzamiento.md` y `docs/17-marca-y-comunicacion.md`, pendientes de aprobación. Hecho, probado en local y publicado en pruebas con autorización del propietario (versión d8750a52, también en GitHub): caché de páginas públicas, icono, vista previa al compartir, RSS `/novedades.xml`, `/prensa` y `/preguntas-frecuentes`. 362 pruebas; recorridos de la web compilada y del panel sin problemas. La caché no se puede comprobar en workers.dev: solo con el dominio propio.
- Lista automática `npm run preflight-production -w @ag/web` (solo lee) y guía 08. Hoy: 1 de 10 puntos listos; lo demás depende de las decisiones del propietario (dominio, titular, correo, revisión legal).

## Pendiente del propietario (también en el panel › Tareas)
- Decidir las 3 frases dudosas (las 328 fichas delegadas constan revisadas desde el 03-12-2026).
- Aprobar las fichas de llegadas irregulares, los textos legales y el texto de financiación.
- Descargar los informes de llegadas irregulares (Interior).
- Seguridad de las cuentas: verificación en dos pasos en GitHub y Cloudflare y avisos de seguridad de GitHub (tres tareas nuevas en el panel).
- Cuando ocurra: anotar la toma de posesión (panel › Legislatura) y aprobar las primeras evaluaciones.
- Para la Fase 18 (cada paso es una tarea del panel con instrucciones; las técnicas aparecen cuando toca): dominio (gasto anual), nombre del titular y correo, licencia del código, revisión legal, decisión sobre las fichas pendientes y autorización de apertura; después, Access y Turnstile del dominio nuevo y el límite de peticiones.

## Avisos
- Producción sigue sin tocar (sin datos). Todo lo publicado está en la web de pruebas (última versión b0cedcb8).
- No se ha comprobado todavía que GitHub (Datos diarios) pueda descargar de www.seg-social.es: la primera ejecución con el conector de pensiones será la del 03-12-2026. Si fallara, el panel › Datos lo avisará y se estudiará (sin eludir bloqueos).
- En la base LOCAL las dos fichas de pensión media y su enlace a PP-PEN-0001 se aprobaron con el usuario de prueba `u-prueba-local` (solo para probar; en pruebas constan a nombre del propietario).
- En la base LOCAL el enlace de PP-VIV-0001 con los visados conserva la nota de prueba anterior («Contexto: …»); en pruebas está la definitiva.
- En la base LOCAL hay una evaluación «no evaluable» de prueba en PP-ADM-0016 (solo local).
