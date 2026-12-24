# 01 · Requisitos funcionales y no funcionales

Documento derivado del encargo del propietario ("Prompt maestro"). Las prioridades se expresan como **MVP** (primera versión pública), **V2** y **Futuro**.

## 1. Actores

| Actor | Descripción |
|---|---|
| Ciudadano | Consulta la web pública y envía sugerencias. Sin registro. |
| Revisor | Revisa candidatos detectados, evidencias y sugerencias. No publica. |
| Editor/Administrador | Aprueba metodologías, publica, corrige, gestiona usuarios. |
| Sistema automático | Consulta fuentes, detecta candidatos, actualiza indicadores. **Nunca publica.** |

## 2. Requisitos funcionales por módulo

### M1 · Portal público (MVP)
- RF-1.1 Inicio con: descripción, estado de la auditoría, nº de compromisos (total y por partido), indicadores monitorizados, fecha de última actualización de datos y de última revisión de fuentes, áreas temáticas, accesos a comparador, metodología y fuentes.
- RF-1.2 Todas las cifras del inicio se calculan desde la base de datos; **si no hay datos se muestra un estado vacío explicativo**, nunca cifras de relleno.
- RF-1.4 (23-12-2026) La vista principal de cada página se entiende sin leer; el detalle va plegado o un paso más allá. Ver «Objetivo de la web» en `CLAUDE.md`.
- RF-1.5 (23-12-2026) Cada contenido se comparte como imagen (cuadrada u horizontal) con un botón.
- RF-1.6 (23-12-2026) Noticias en la portada: avances en promesas (últimos 7 días) y Gobierno, con aprobación humana.
- RF-1.3 Diseño adaptable a móvil, accesible (WCAG 2.1 AA como objetivo).

### M2 · Compromisos (MVP)
- RF-2.1 Ficha con todos los campos de `03-modelo-datos.md` §Compromiso.
- RF-2.2 26 categorías fijas + subcategorías configurables.
- RF-2.3 Filtros: partido, categoría, fecha, estado, tipo, grado de cumplimiento. Búsqueda de texto.
- RF-2.4 Historial público de cambios de cada ficha.

### M3 · Investigador automático (V2, prioritario tras el MVP)
- RF-3.1 Catálogo de fuentes monitorizadas con los campos exigidos (nombre, entidad, partido, tipo, URL, método, frecuencia, última comprobación, resultado, errores, cobertura temporal, condiciones de acceso).
- RF-3.2 Detección de documentos nuevos y flujo de 14 pasos hasta "ficha preliminar en revisión".
- RF-3.3 Clasificación de cada fragmento en 8 tipos de declaración (ver metodología §2).
- RF-3.4 Detección de duplicados y agrupación de declaraciones repetidas.
- RF-3.5 Registro de cobertura y limitaciones por fuente.

### M4 · Evidencias (MVP)
- RF-4.1 Múltiples evidencias por compromiso, 10 tipos.
- RF-4.2 Guardar URL, título, autor, fecha, organismo/medio, fragmento breve, minuto, transcripción (si los derechos lo permiten), fecha de consulta, huella SHA-256 del contenido descargado.
- RF-4.3 Comprobación periódica de enlaces; un enlace caído se marca "no disponible" conservando la referencia y, si existe, el enlace a una copia en archivo público (p. ej. Internet Archive). Nunca se sustituye por otra fuente automáticamente.

### M5 · Motor de evaluación (MVP para tipos A y B; resto V2)
- RF-5.1 Metodología por compromiso, **aprobada por un humano antes de evaluar**.
- RF-5.2 8 estados (ver metodología §5).
- RF-5.3 Cuantitativos: valor inicial, objetivo, actual, unidad, fechas, fuente, fórmula, periodo.
- RF-5.4 Porcentaje solo si la fórmula es válida; sin datos ⇒ "No evaluable"/"Sin avances acreditados", nunca 0 %.
- RF-5.5 La trayectoria lineal de referencia se etiqueta como tal, nunca como predicción.

### M6 · Indicadores (MVP: 10–15 indicadores)
- RF-6.1 Ficha metodológica por indicador.
- RF-6.2 Comparación antes/después del inicio de la legislatura (fecha configurable).
- RF-6.3 Si INE y Eurostat difieren, se muestran ambos con explicación.

### M7 · Conectores (MVP: INE, Eurostat, BOE; V2: resto)
- RF-7.1 Un conector independiente por organismo, con interfaz común.
- RF-7.2 Se conserva el dato original (bruto) y el normalizado.

### M8 · Históricos y gráficas (MVP)
- RF-8.1 Observaciones **inmutables**; las revisiones del organismo crean una nueva versión enlazada a la anterior.
- RF-8.2 Gráficas con: periodo previo, periodo de Gobierno, objetivo, valor actual, fecha, fuente, diferencias entre organismos.
- RF-8.3 Aviso visible: "Correlación no implica causalidad".

### M9 · Comparador PP–Vox (V2)
- RF-9.1 Agrupación de compromisos equivalentes solo cuando un revisor lo confirma.
- RF-9.2 Distinción visible entre responsabilidad electoral y ejecutiva.

### M10 · Panel de administración (MVP básico; completo en V2)
- RF-10.1 Secciones: dashboard, compromisos, revisión de candidatos, fuentes, indicadores, estadísticas, errores, sugerencias, usuarios, historial, configuración, estado del sistema.
- RF-10.2 Acciones: aprobar, rechazar, modificar, archivar, vincular evidencias, cambiar indicadores, aprobar metodologías, corregir datos, publicar.
- RF-10.3 Registro de quién y cuándo en cada acción.

### M11 · Buzón ciudadano (V2)
- RF-11.1 Formulario con explicación obligatoria y fuente recomendada.
- RF-11.2 Protección antispam (Cloudflare Turnstile + límites de frecuencia).
- RF-11.3 Correo electrónico opcional; datos personales mínimos y borrado programado.

### M12 · Transparencia y metodología (MVP)
- RF-12.1 Página pública de metodología (contenido de `04-metodologia.md`).
- RF-12.2 Historial público de correcciones.

## 3. Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-1 | Coste de infraestructura 0 € en el MVP (planes gratuitos). |
| RNF-2 | Funciona con el ordenador del propietario apagado. |
| RNF-3 | La web sigue funcionando sin IA. |
| RNF-4 | Tiempo de carga < 2 s en móvil 4G para páginas principales. |
| RNF-5 | Ningún secreto en el repositorio. |
| RNF-6 | Copias de seguridad automáticas y exportación de datos abierta (CSV/JSON). |
| RNF-7 | Arquitectura multipartido y multilegislatura sin reconstrucción. |
| RNF-8 | Todo cambio de datos publicado queda auditado. |
| RNF-9 | Pruebas automáticas para motor de evaluación y conectores. |
