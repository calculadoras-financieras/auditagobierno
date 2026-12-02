# Estado del proyecto

**Última actualización:** 02-12-2026
**Situación:** web de pruebas completa y funcionando (https://auditagobierno-staging.ag-web.workers.dev, protegida con Cloudflare Access). Falta la publicación abierta (Fase 18) y lo que depende de la toma de posesión del Gobierno.

## Cifras en la web de pruebas (02-12-2026)
- 419 promesas publicadas (PP, VOX y compartidas), todas con cita literal, página del programa y metodología aprobada. 309 publicadas por delegación (M-028) siguen pendientes de la revisión del propietario.
- 47 estadísticas oficiales publicadas (INE, Eurostat, Seguridad Social, SEPE, Ministerio de Vivienda, Ministerio de Sanidad), cada una con su control de actualización propio.
- 44 enlaces entre promesas y estadísticas.
- Frases candidatas del buscador: 0 sin clasificar; 3 dudosas esperan el criterio del propietario; 281 marcadas como vagas (no son promesas).

## Terminado y probado
- **Fases 0–12, 14, 15 y 16** (ver ROADMAP.md).
- **Reloj de la legislatura, plazos y barra de ritmo** (M-031): fechas oficiales del Real Decreto 806/2026; la cuenta del Gobierno, los plazos y la barra del millón de viviendas empiezan el día de la toma de posesión, que el propietario anota en el panel › Legislatura.
- **Sistema de evaluación** (T-057): propuestas con pruebas oficiales, panel › Evaluaciones (aprobar o rechazar), historial público en cada ficha. La base de datos impide evaluar antes de la toma de posesión y aprobar estados sin prueba.
- **Registro de actualización de datos** (panel › Datos, T-056) y **tareas periódicas del propietario** (panel › Tareas).
- **Fuentes semiautomáticas**: listas de espera (PDF del Ministerio de Sanidad, extracción verificada); llegadas irregulares (guía 06, a la espera de la descarga del propietario).
- Comprobaciones de GitHub en verde; aviso de seguridad de `ws` corregido (T-055).

## Parcial
- **Fase 13 (buscador automático)**: busca en los programas descargados; falta vigilar documentos nuevos. En curso: vigilancia de las referencias del Consejo de Ministros (La Moncloa; su robots.txt lo permite).
- **Fase 17 (seguridad)**: cabeceras, CSP y recorrido completo hechos; faltan pruebas del panel con sesión iniciada y de carga.
- **Fase 19 (mantenimiento)**: registro de datos y tareas hechos; faltan avisos al propietario cuando algo falle.
- **Tareas programadas de GitHub**: nunca se han ejecutado solas (solo a mano). Comprobación programada para el 03-12-2026 a las 13:00; si siguen sin ejecutarse, se propondrá lanzarlas desde Cloudflare (requiere autorización).
- **Visados de obra (construcción)**: lector hecho; falta que el propietario confirme los títulos de las columnas.

## Pendiente del propietario (también en el panel › Tareas)
- Revisar las 309 fichas publicadas por delegación y decidir las 3 frases dudosas.
- Descargar los informes de llegadas irregulares (Interior) y confirmar las columnas de los visados.
- Cuando ocurra: anotar la toma de posesión (panel › Legislatura) y aprobar las primeras evaluaciones.
- Para la Fase 18: dominio (gasto de 10–20 €/año), nombre del titular y correo para los textos legales, revisión legal y autorización de publicación.

## Avisos
- Producción sigue sin tocar (sin datos). Todo lo publicado está en la web de pruebas.
- En la base LOCAL hay una evaluación «no evaluable» de prueba en PP-ADM-0016 (solo local).
