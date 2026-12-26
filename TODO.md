# Tareas pendientes

## Pendiente a 25-12-2026
- [x] Agentes, pasos A, B y C (`docs/18-agentes.md`).
- [ ] Propietario: decidir en el panel las 4 alertas y las 2 noticias, con las recomendaciones de `.agentes/informes/2026-12-25.md`.
- [x] Asistente: la vigilancia del Consejo de Ministros se saltó un real decreto-ley (RTVE, 21-12-2026, RDL 48/2026). Corregido, con pruebas, y repasadas las referencias desde el 29-11-2026.
- [x] Corrección subida a GitHub (25-12, 23:21).
- [ ] Asistente: comprobar la primera «Datos diarios» de GitHub con el lector nuevo (26-12).
- [ ] Propietario: decidir en el panel la alerta nueva de RTVE (Real Decreto-ley 48/2026); el informe del 25-12 no la analiza.
- [ ] Asistente: antigüedad máxima de los datos trimestrales (75 y 170 días) más corta que su calendario: avisa de un retraso falso cada trimestre. Revisar los trimestrales y pedir aprobación.
- [ ] Asistente: vigilar la primera evaluación real que recorra analista → verificador → carga (tras la toma de posesión).


## Pendiente a 24-12-2026
- [x] Lista de plazos y cifras aprobada y aplicada en pruebas (24-12, M-043).
- [ ] Asistente: rehacer la base local para que `sync --target local` funcione (PP-VIV-0001 v2 distinta solo en local).
- [ ] Propietario: comprar revisandopromesas.es y .com y reservar @revisapromesas en redes (guía 09).
- [ ] Asistente, **antes de abrir al público**: tras publicar una versión nueva, la copia de 5 minutos de cada página puede pedir los estilos de la versión anterior y verse sin diseño (visto en local el 24-12; en la web de pruebas no hay copia). Solución prevista: que la copia dependa de la versión publicada (`lib/page-cache.ts`).
- [x] Publicación del rediseño en la web de pruebas autorizada y hecha (24-12).
- [ ] Propietario: validar las fuentes de noticias (M-037). Las palabras sencillas (M-036), aprobadas el 24-12.
- [x] Propietario: verificación en dos pasos en GitHub y Cloudflare (24-12, según el propietario).
- [ ] Propietario: proteger la rama `main` en GitHub (panel › Tareas).
- [ ] Propietario: a primeros de enero, descargar el informe de Interior a 31-12-2026 (el del 15-12 no hace falta: solo se usan los de fin de mes, T-066).
- [x] Programa en el PC del propietario para el informe de Interior (T-071), probado con el informe de noviembre.
- [ ] Cada vez que el propietario pregunte qué falta: mirar si toca el informe de Interior del mes anterior (desde el día 3) y pedírselo (T-072).
- [ ] Al abrir la web al público: preparar un aviso por correo solo si la web entera se cae (T-072).
- [ ] Enero de 2027: comprobar el primer uso real del aviso de Interior (informe a 31-12-2026).
- [x] Asistente (24-12, todo correcto): tras publicar, comprobar «Comprobaciones» y «Datos diarios» en GitHub y que La Moncloa y Europa Press responden desde allí.
- [ ] Asistente: quitar `LegislatureClock.astro` si nadie lo usa (la portada ya no lo usa).

## Pendiente a 22-12-2026
- [x] Propietario: volver a entrar en GitHub y autorizar subir los cambios del 22-12 (23-12).
- [x] Asistente: «Comprobaciones» de GitHub corregida; en verde el 24-12.
- [ ] Propietario: revisar en el panel › Alertas 1 alerta del BOE y 3 del Consejo de Ministros.
- [x] Propietario: claves de recuperación fuera de la carpeta del proyecto (24-12, comprobado).
- [x] Informe de Interior a 30-11-2026: ya descargado y leído.
- [ ] Asistente: anotar resultados de la Junta Electoral Central cuando se publiquen en el BOE (no localizados el 22-12) y la constitución de las Cortes (23-12).

## Propietario (decisiones)
- [x] Aprobar metodología y arquitectura (30-11-2026).
- [x] Decisiones abiertas resueltas (30-11-2026): M-005, M-006, M-009 a M-012 en `DECISIONS.md`.
- [ ] Más adelante: constituir una asociación sin ánimo de lucro como titular (M-010).
- [x] Autorizar la Fase 3.
- [x] Autorizar la Fase 4.
- [x] Cuentas de GitHub y Cloudflare conectadas; correo noreply configurado.
- [x] Autorizadas y hechas: corrección de autor, repositorio público, D1 staging/prod, web de pruebas.
- [x] Fase 4 validada por el propietario ("Sí, adelante", 30-11-2026).
- [x] Siguiente fase elegida: Fase 9 (conectores).
- [x] Fase 9 validada; Fase 10 iniciada.
- [x] 6 fichas aprobadas por el propietario (30-11-2026); figura como "Propietario de AuditaGobierno".
- [x] Correo real del propietario en `u-propietario` (comprobado en la base de pruebas el 01-12-2026).
- [x] Fase 10 validada; Fase 11 hecha.
- [x] Fase 11 hecha; el propietario eligió continuar con las Fases 7–8.
- [x] Descarga autorizada; programas de PP y VOX descargados (fuera del repositorio), con huella y copia archivada.
- [x] Lote 1 aprobado (30-11-2026), con las nucleares como compromiso compartido; publicado en la web de pruebas.
- [x] Fases 7–8 validadas por el propietario (01-12-2026).
- [ ] Revisar los textos de comparación INE/Eurostat añadidos a las fichas (`docs/fichas/indicadores.md`). Tarea del panel «revisar-comparaciones» (02-12-2026).
- [ ] (Opcional) Cambiar el subdominio "ag-web" de workers.dev en el panel de Cloudflare → Workers → Subdominio.

## Técnico (siguiente fase)
- [x] Fases 7–8 (sistema): fichas JSON validadas, importación en revisión, aprobación con auditoría, migración 0009, herramientas de evidencias, páginas públicas, 131 pruebas.
- [x] Fases 7–8 (contenido): 2 evidencias (programas PP y VOX) y lote 1 de 20 compromisos, citas verificadas literalmente contra el PDF; importados en revisión en la base local.
- [x] Herramienta `npm run verify-quotes -w @ag/commitments`: 710 de 710 citas comprobadas y huella de los dos PDF correcta (02-12-2026). Requiere data/raw/<partido>.raw.txt (pdftotext).
- [x] Indicador de viviendas terminadas (MIVAU): conector y fichas preparados (01-12-2026).
- [x] Fichas de vivienda aprobadas y publicadas por el propietario; datos cargados en pruebas (01-12-2026).
- [x] Indicadores de vivienda enlazados con PP-VIV-0001 en pruebas (aprobado por el propietario, 01-12-2026).
- [x] Citas de dos páginas (migración 0016, «págs. 42–43» en la ficha).
- [x] Metodologías del lote 1 redactadas (20), validadas y probadas en local.
- [x] 20 metodologías aprobadas por el propietario (01-12-2026): viviendas terminadas, IPC de la fórmula legal, umbrales 50 % y mayoría de años. Publicadas en la web de pruebas.
- [x] Indicador de viviendas terminadas en el catálogo (pendiente de aprobación).
- [ ] Evaluaciones: empezarán cuando se publique en el BOE la toma de posesión del Gobierno (registrar la legislatura XVI como verificada).
- [x] Comprobación mensual automática de derogaciones en la API del BOE (Fase 16, verificada).
- [ ] Registrar como evidencias de partida el calendario de cierre nuclear y el mecanismo de contratación en origen vigentes: no se pudieron identificar con certeza en el BOE el 02-12-2026 (la API de legislación consolidada no los devuelve); hacerlo al preparar la primera evaluación de PPVOX-ENE-0001 y PP-INM-0001.
- [x] Lotes 2 a 11 de compromisos (438 publicados). Entrevistas y debates: se añadirán a mano con fuente, para los dos partidos por igual (T-058).
- [x] Flujo de corrección pública de compromisos ya publicados y de sus citas (panel, migración 0016). Probado en local. Falta aplicarlo en pruebas y que el propietario haga la corrección de PP-PEN-0001 (página 42 → 42–43).
- [x] Panel: aprobación de compromisos, metodologías, indicadores, evaluaciones, hitos, tareas y alertas con pantallas; las cargas masivas siguen como programas que lanza Claude con autorización en el chat.
- [x] Revisión de datos personales antes de publicar el repositorio (M-011): autor reescrito y sin correo personal en el historial.
- [x] Fase 5: aviso "Iniciativa independiente y no gubernamental" en cabecera y pie (M-012), comprobado en local el 01-12-2026.
- [x] Fase 5: cifras del CIS (estudio 3587), relación problema → área y texto de metodología aprobados por el propietario (01-12-2026).
- [x] Fase 12 y cifras v2 del CIS aprobadas y publicadas en pruebas (01-12-2026).
- [x] Fase 14: candidatos cargados en la base de pruebas y bandeja `/admin/candidatos` publicada (01-12-2026).
- [x] Candidatos clasificados (0 sin clasificar; 3 dudosos para el propietario).
- [x] Fichas de los candidatos aceptados preparadas y publicadas (lotes 2–10).
- [x] Fase 13: vigilancia diaria de las referencias del Consejo de Ministros (publicada en pruebas el 02-12-2026).
- [x] Fase 13 (resto): descartada la vigilancia automática de las webs de los partidos y del Congreso (bloqueos y trato desigual, T-058).
- [ ] Cada mes: añadir el nuevo barómetro del CIS en `data/portada/` y pedir su aprobación. Desde el 03-12-2026 la tarea del panel «barometro-cis» aparece sola el día 10 del mes siguiente al último barómetro y desaparece al añadirlo. Comprobado el 03-12-2026: no hay barómetro de diciembre (los documentos 3588–3593 no existen); el de diciembre de 2025 salió el 12-12.
- [ ] Más adelante: valorar fotos con licencia libre tema a tema (T-047).
- [x] Fase 3: migraciones SQL de D1 escritas y probadas (44 pruebas + D1 local).
- [x] Fase 4 (parte local): monorepo, Astro + Cloudflare, D1 local, Vitest, comprobación de tipos, CI y Dependabot. Probado.
- [x] Fase 4 (parte remota): sesiones `gh`/`wrangler`, autor noreply, repositorio público, CI verde en GitHub, D1 staging/prod con migraciones, web de pruebas desplegada y comprobada.
- [x] Dependabot: no hay propuestas abiertas (02-12-2026). Seguir sin fusionar TypeScript 7 ni @types/node 26.
- [ ] Cargar la legislatura XVI cuando el BOE publique la proclamación de electos (estado `hipotesis` hasta entonces).
- [x] URL oficiales de los programas 2026 de PP y VOX registradas como evidencias (lote 1).
- [x] Primeras 6 series verificadas (IPC, EPA, PIB, paro mensual Eurostat, IPCA, deuda) — `docs/10-conectores.md`.
- [x] Fase 10 (motor): fichas redactadas, migración 0008, captura con revisiones, motor de evaluación determinista, 101 pruebas, prueba real en D1 local.
- [x] Fase 10 (cierre): 0008 en staging, usuario propietario, fichas aprobadas, histórico cargado (422 observaciones).
- [ ] Fase 18: seguir la guía 08 y `npm run preflight-production -w @ag/web` (16 migraciones pendientes en producción; se aplican con autorización).
- [x] Captura automática diaria de indicadores en GitHub Actions (Fase 16).
- [x] Rupturas de serie IPC/IPCA: el INE mantuvo las tasas anuales (comprobado 2025) y las series nuevas traen histórico desde 2018 → no hace falta enlace.
- [x] Estadísticas ampliadas: 47 publicadas en pruebas (02-12-2026).
- [x] Vigilancia del BOE y del Consejo de Ministros con alertas para revisión humana (boe_alerts, cm_alerts).
- [x] Seguridad Social: conector de afiliación (02-12-2026). Congreso: bloquea a los clientes automáticos (T-058).
- [ ] Confirmar en Fase 13 las condiciones de la YouTube Data API sobre subtítulos.

## Revisión frente al plan maestro (01-12-2026)
- [x] Catálogo de fuentes vigiladas (Módulo 3) sincronizado y actualizado por las tareas; visible en `/fuentes`.
- [x] Páginas públicas de metodología, fuentes y correcciones (Módulos 1 y 12); aviso «Corregido el…» en las fichas.
- [x] Documentos técnicos actualizados (arquitectura, modelo de datos, automatizaciones, seguridad, fuentes).
- [x] Copia de seguridad externa decidida: diaria, cifrada, en GitHub (T-053). Tarea `copia-seguridad.yml` preparada y probada en local (exportar, cifrar, descifrar, restaurar).
- [x] Clave `BACKUP_PASSPHRASE` creada por el propietario; primera copia correcta el 01-12-2026.
- [x] wrangler 4.164.0 aplicado (01-12-2026; propuesta #6 de Dependabot). #3 y #5 las cerró Dependabot.
- [ ] Dependencias indirectas con menos de 14 días: `@astrojs/cloudflare` arrastra wrangler 4.169.1 (29-11) y `@cloudflare/vite-plugin` 1.70.2 (25-11, con wrangler 4.168.0). Se intentó fijarlas con «overrides» y npm reescribió miles de líneas del fichero de versiones: se deshizo. Cumplirán la regla solas el 13-12-2026; entonces, revisar (y comprobar si las nuevas versiones ya traen `ws` ≥ 8.23.0 para poder quitar la regla «overrides», T-055).
- [x] Exportación pública de datos en CSV/JSON (RNF-6): `/datos`, publicada en pruebas el 01-12-2026.
- [x] Legal: texto precisado sobre encuestas (M-019, 01-12-2026). Pendiente: revisión por un profesional antes de la Fase 18.
- [x] Las alertas del BOE se revisan en el panel (`/admin/alertas`).

## Fase 6 (panel)
- [x] Panel construido y probado (local y pruebas automáticas); desplegado cerrado en la web de pruebas.
- [x] Cloudflare Access activado (política «Cloudflare account», sesión 24 h); dominio del equipo y AUD configurados; correo del propietario actualizado; acceso real comprobado por el propietario.
- [x] Sin sesión, toda la web de pruebas redirige al inicio de sesión de Access (comprobado, también formularios y tokens falsos).
- [ ] Activar Access también en producción (solo `/admin`) cuando exista el dominio propio (Fase 18).
- [x] Corrección pública desde el panel y buzón de sugerencias (Fase 15).
- [x] Candidatos: preselección por el asistente y botón «Publicar lote» (M-025); frases vagas como contexto (M-026). Probado en local.
- [x] Lote 02 (vivienda): publicado por el propietario en pruebas (27 fichas; 47 compromisos publicados en total). Corrección de PP-PEN-0001 (páginas 42–43) hecha por el propietario.
- [x] Lote 03 publicado por el propietario (110 compromisos publicados en pruebas).
- [x] 4 correcciones de citas publicadas, aprobadas por el propietario y aplicadas a su nombre en pruebas (5 correcciones públicas en total).
- [x] Revisar las fichas publicadas por delegación: las 328 constan revisadas por el propietario desde el panel el 03-12-2026 (M-032).
- [x] Todas las frases candidatas clasificadas (lotes 02-10): 419 compromisos publicados en pruebas.
- [x] Repaso de los programas completos (02-12-2026): 19 promesas nuevas (lote 11). Las medidas restantes sin ficha son declaraciones generales sin objetivo comprobable.
- [x] Repaso de las medidas completas de ambos programas hecho (lote 11).
- [x] Lotes por orden del CIS completados (todas las frases clasificadas).
- [x] Estado del país: 30 indicadores publicados en pruebas (02-12-2026, criterio M-029).
- [x] Paro registrado (SEPE) y afiliación a la Seguridad Social (total y extranjeros): publicados en pruebas (02-12-2026); 33 indicadores.
- [x] Llegadas irregulares: vía semiautomática decidida (guía 06 y tarea del panel, 02-12-2026).
- [ ] Propietario: cuando se publique en el BOE, anotar en el panel › Legislatura la toma de posesión (y la investidura). Asistente: anotar los resultados oficiales de la Junta Electoral Central cuando se publiquen, con aprobación del propietario.
- [x] Aviso en el panel cuando venza un plazo (tarea «plazos vencidos», 02-12-2026).
- [ ] Más adelante: mapa de la legislatura y «ver cómo estaba en tal mes» cuando haya evaluaciones.
- [x] Sistema de evaluación publicado en pruebas (02-12-2026, T-057).
- [ ] Tras la toma de posesión: proponer en bloque «sin avances acreditados» o el estado que corresponda a cada promesa, con sus pruebas.
- [x] Listas de espera de junio de 2026: descargado con autorización (03-12-2026), extraído, comprobado (897.259 pacientes; 124 días) y publicado en pruebas.
- [x] Informes de Interior descargados por el propietario (03-12-2026) y lector hecho y probado (T-066).
- [ ] Propietario: aprobar las dos fichas de llegadas irregulares (12 meses y anual) para publicarlas en pruebas; después, proponer su enlace con las promesas de inmigración.
- [x] (24-12, localizado) Propietario: si puede, enviar a Claude el enlace exacto de la página de interior.gob.es donde están los informes (la ficha hoy enlaza la portada del Ministerio, porque Claude no puede abrir esa web).
- [x] Tareas programadas de GitHub: empezaron a ejecutarse solas el 02-12-2026 (Comprobaciones mensuales 05:38 UTC, Datos diarios 07:59 UTC). El panel › Datos avisa si pasan más de 36 h sin consultar.
- [x] Visados de obra nueva (Ministerio de Transportes): columnas confirmadas el 02-12-2026 con la tabla del Centro Regional de Estadística de Murcia y las cifras de 2024 del Ministerio (127.721); ficha y conector hechos, 104 meses cargados y probados en local.
- [x] Visados de obra nueva: aprobada por el propietario y publicada en pruebas (02-12-2026; 104 meses, 51 estadísticas públicas).
- [x] Visados de obra nueva enlazados con PP-VIV-0001 como contexto; aprobado por el propietario («Sí, enlázala») y publicado en pruebas (02-12-2026). 47 enlaces.
- [x] Pensión media (Seguridad Social): lector de .xlsx, histórico de 76 meses (ago-2020 a nov-2026) y conector que añade cada mes nuevo solo; dos fichas (total y jubilación) aprobadas por el propietario y publicadas en pruebas (02-12-2026).
- [ ] 03-12-2026: comprobar que la tarea «Datos diarios» de GitHub actualiza la pensión media (primera vez que GitHub consulta www.seg-social.es); si falla, ver el motivo en el panel › Datos.
- [x] Copia de seguridad del 03-12-2026: no se guardó porque la comprobación fallaba («FOREIGN KEY constraint failed»); la copia era correcta. Corregida la comprobación (T-065), publicada y probada en GitHub: copia a mano del 03-12-2026 correcta y guardada. «Datos diarios»: ejecuciones correctas (la hora real de GitHub varía; es normal).
- [x] Pensión media (total y jubilación) enlazada con PP-PEN-0001 como contexto; aprobado por el propietario y publicado en pruebas (02-12-2026).
- [x] Salario medio (INE ETCL1527): aprobado y publicado en pruebas el 02-12-2026.
- [ ] Siguientes estadísticas «movibles» sin API sencilla (requieren conector propio o vía semiautomática): llegadas irregulares (Interior, quincenal), balance de criminalidad (Interior, trimestral; interior.gob.es y su Portal Estadístico de Criminalidad responden 403 a clientes automáticos, comprobado el 02-12-2026: solo sería posible con descarga manual del propietario, si lo decide). Antes también: listas de espera sanitarias (Ministerio de Sanidad), precio del alquiler (INE), salario medio, delincuencia (Ministerio del Interior), llegadas irregulares (Interior), pensión media (Seguridad Social). Antes: ampliar mucho las estadísticas (desigualdad, educación, sanidad, etc.), ordenadas por las preocupaciones del CIS y la relevancia en el debate (petición del propietario, 01-12-2026). Cada indicador con fuente oficial y aprobación del propietario.

## Para abrir la web al público (Fase 18) — pendiente del propietario
- [x] Turnstile creado y buzón activado en pruebas (01-12-2026).
- [x] Envío de prueba del propietario en el buzón de pruebas: recibido, moderado (spam) y registrado (01-12-2026).
- [x] Titular y correo (M-035), 03-12-2026.
- [ ] Propietario: texto de financiación para Preguntas frecuentes (por ejemplo, «con fondos propios del titular; sin subvenciones ni donaciones»).
- [ ] Sin abogado (M-034): revisión conservadora hecha por Claude; falta que el propietario lea y apruebe los textos (tarea del panel «revision-legal»); entonces `LEGAL_DRAFT = false`.
- [x] Licencia del código: MIT (M-033), 03-12-2026.
- [x] Textos legales completos en borrador (02-12-2026): aviso legal y condiciones de uso, privacidad y cookies, primera capa en el buzón, pie con enlaces (docs/08-legal.md § 4).
- [ ] Si se activa Cloudflare Web Analytics (M-024): actualizar antes /privacidad (hoy dice, con verdad, que no hay analítica) y permitir su script en la CSP.
- [ ] **Agentes, paso D (al abrir la web, `docs/18-agentes.md`):** con el dominio, `/privacidad` y CSP, analítica (M-024), programa semanal de visitas y búsquedas en `.agentes/visitas/` y tarea semanal del director.
- [ ] **Agentes, al abrir la web:** el parte, los tres agentes, su bloqueo y la tarea diaria miran solo la base de pruebas. Decidir con el propietario cómo vigilan también la pública (solo lectura) y probarlo antes de abrir.
- [ ] Dominio propio (M-021, más adelante) y, con él, Cloudflare Web Analytics sin cookies (M-024) y Access solo en `/admin`.

## Lanzamiento (docs/16 y 17, propuestos el 02-12-2026)
- [ ] Propietario: aprobar o cambiar el plan de lanzamiento y la marca. Al aprobarlos, Claude convierte P1–P8 en tareas del panel con instrucciones (reservar nombres en redes, correo con el dominio, Search Console y Bing, prueba previa, segunda persona revisora, lista de contactos, nota de prensa, alerta de Google).
- [ ] La caché de páginas (publicada en pruebas el 02-12-2026, versión d8750a52) solo se podrá comprobar de verdad con el dominio propio (en workers.dev no actúa).
- [ ] Pendiente técnico del plan: T2 (prueba de carga con caché y vigilancia del consumo), T5 (botones de compartir sin rastreadores), T10 (analítica sin cookies, M-024), T11 (vuelta atrás probada), T12 (publicaciones sugeridas en el panel); imagen para compartir de cada ficha (idea 1 del doc. 17).
- [ ] Propietario: texto de financiación (`OWNER.funding` en `lib/legal.ts`) para Preguntas frecuentes y Prensa; va con la tarea «datos-titular».

## Seguridad (auditoría integral del 02-12-2026, docs/06-seguridad.md)
- [x] Revisión completa: panel, rutas camufladas, SQL, XSS, secretos e historial, GitHub Actions, dependencias, cabeceras y CSP.
- [x] Corregidos: carga de código incompatible con Cloudflare (posible error 500 en los botones del panel), `Referer` mal formado (500 → 403), Turnstile ligado al dominio, páginas 404/500 propias, `security.txt` y `SECURITY.md`. Pruebas nuevas en cada caso.
- [ ] Propietario (tareas del panel): verificación en dos pasos en GitHub y Cloudflare; avisos de seguridad y regla de protección de `main` en GitHub.
- [x] Copias: opción A, cifradas en GitHub (T-064), 03-12-2026.
- [ ] Con el dominio: regla gratuita de límite de peticiones (tarea «limite-peticiones»).
- [ ] Antes del 31-10-2027: renovar la fecha de caducidad de `security.txt` (una prueba lo recuerda).
- [ ] Propietario: recorrer el panel de la web de pruebas con su sesión (último punto de la Fase 17). Tarea del panel «recorrer-panel-pruebas».
