# Tareas pendientes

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
- [ ] Validar las Fases 7–8 en https://auditagobierno-staging.ag-web.workers.dev/compromisos y elegir la siguiente fase.
- [ ] Revisar los textos de comparación INE/Eurostat añadidos a las fichas (`docs/fichas/indicadores.md`).
- [ ] (Opcional) Cambiar el subdominio "ag-web" de workers.dev en el panel de Cloudflare → Workers → Subdominio.

## Técnico (siguiente fase)
- [x] Fases 7–8 (sistema): fichas JSON validadas, importación en revisión, aprobación con auditoría, migración 0009, herramientas de evidencias, páginas públicas, 131 pruebas.
- [x] Fases 7–8 (contenido): 2 evidencias (programas PP y VOX) y lote 1 de 20 compromisos, citas verificadas literalmente contra el PDF; importados en revisión en la base local.
- [ ] Llevar al repositorio la herramienta de verificación de citas contra el PDF (hoy es un script de trabajo; requiere pdftotext).
- [x] Indicador de viviendas terminadas (MIVAU): conector y fichas preparados (01-12-2026).
- [x] Fichas de vivienda aprobadas y publicadas por el propietario; datos cargados en pruebas (01-12-2026).
- [x] Indicadores de vivienda enlazados con PP-VIV-0001 en pruebas (aprobado por el propietario, 01-12-2026).
- [ ] Permitir citas que ocupan dos páginas (página final) y mostrarlo en la ficha (caso PP-PEN-0001, páginas 42–43).
- [x] Metodologías del lote 1 redactadas (20), validadas y probadas en local.
- [x] 20 metodologías aprobadas por el propietario (01-12-2026): viviendas terminadas, IPC de la fórmula legal, umbrales 50 % y mayoría de años. Publicadas en la web de pruebas.
- [x] Indicador de viviendas terminadas en el catálogo (pendiente de aprobación).
- [ ] Evaluaciones: empezarán cuando se publique en el BOE la toma de posesión del Gobierno (registrar la legislatura XVI como verificada).
- [x] Comprobación mensual automática de derogaciones en la API del BOE (Fase 16, verificada).
- [ ] Registrar como evidencias de partida: calendario de cierre nuclear vigente y mecanismo de contratación en origen vigente.
- [ ] Lote 2 de compromisos (resto de medidas de ambos programas; entrevistas, debates y Diario de Sesiones más adelante).
- [x] Flujo de corrección pública de compromisos ya publicados y de sus citas (panel, migración 0016). Probado en local. Falta aplicarlo en pruebas y que el propietario haga la corrección de PP-PEN-0001 (página 42 → 42–43).
- [ ] Fase 6 (panel): sustituir los scripts de aprobación por pantallas.
- [x] Revisión de datos personales antes de publicar el repositorio (M-011): autor reescrito y sin correo personal en el historial.
- [x] Fase 5: aviso "Iniciativa independiente y no gubernamental" en cabecera y pie (M-012), comprobado en local el 01-12-2026.
- [x] Fase 5: cifras del CIS (estudio 3587), relación problema → área y texto de metodología aprobados por el propietario (01-12-2026).
- [x] Fase 12 y cifras v2 del CIS aprobadas y publicadas en pruebas (01-12-2026).
- [x] Fase 14: candidatos cargados en la base de pruebas y bandeja `/admin/candidatos` publicada (01-12-2026).
- [ ] Revisar los candidatos en el panel, empezando por vivienda, economía, empleo, inmigración y sanidad (propietario).
- [ ] Preparar las fichas de compromiso (lote 2) de los candidatos aceptados, con la cita comprobada contra el PDF.
- [ ] Fase 13 (resto): vigilancia de documentos nuevos de las fuentes (webs de partidos, Moncloa) respetando robots.txt.
- [ ] Cada mes: añadir el nuevo barómetro del CIS en `data/portada/` y pedir su aprobación.
- [ ] Más adelante: valorar fotos con licencia libre tema a tema (T-047).
- [x] Fase 3: migraciones SQL de D1 escritas y probadas (44 pruebas + D1 local).
- [x] Fase 4 (parte local): monorepo, Astro + Cloudflare, D1 local, Vitest, comprobación de tipos, CI y Dependabot. Probado.
- [x] Fase 4 (parte remota): sesiones `gh`/`wrangler`, autor noreply, repositorio público, CI verde en GitHub, D1 staging/prod con migraciones, web de pruebas desplegada y comprobada.
- [ ] Dependabot: no fusionar TypeScript 7 (rompe `astro check`) ni @types/node 26; el resto, según la política de 14 días (ver la línea de #3, #5 y #6).
- [ ] Cargar la legislatura XVI cuando el BOE publique la proclamación de electos (estado `hipotesis` hasta entonces).
- [x] URL oficiales de los programas 2026 de PP y VOX registradas como evidencias (lote 1).
- [x] Primeras 6 series verificadas (IPC, EPA, PIB, paro mensual Eurostat, IPCA, deuda) — `docs/10-conectores.md`.
- [x] Fase 10 (motor): fichas redactadas, migración 0008, captura con revisiones, motor de evaluación determinista, 101 pruebas, prueba real en D1 local.
- [x] Fase 10 (cierre): 0008 en staging, usuario propietario, fichas aprobadas, histórico cargado (422 observaciones).
- [ ] Aplicar la migración 0008 en producción (base vacía) cuando se prepare el despliegue público.
- [x] Captura automática diaria de indicadores en GitHub Actions (Fase 16).
- [x] Rupturas de serie IPC/IPCA: el INE mantuvo las tasas anuales (comprobado 2025) y las series nuevas traen histórico desde 2018 → no hace falta enlace.
- [ ] Ampliar a 10–15 indicadores (afiliación Seguridad Social, vivienda, déficit…).
- [ ] BOE: decidir qué disposiciones guardar (tabla nueva) para vigilar compromisos legislativos (Fase 10/16).
- [ ] Investigar acceso a datos abiertos del Congreso (descargas directas) y Seguridad Social.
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
- [ ] Revisar las fichas publicadas por delegación (panel › Compromisos › «Publicadas pendientes de tu revisión») — propietario.
- [x] Todas las frases candidatas clasificadas (lotes 02-10): 419 compromisos publicados en pruebas.
- [ ] Revisar a fondo los programas completos por si quedan promesas que el buscador no detectó (sobre todo en los lotes 09 y 10).
- [ ] En los lotes siguientes, leer cada medida completa del programa (el buscador no detecta todas las frases concretas).
- [ ] Lotes siguientes por orden del CIS: economía/fiscalidad, inmigración, empleo, sanidad, educación… (≈ 350 frases restantes con área + 79 sin área).
- [x] Estado del país: 30 indicadores publicados en pruebas (02-12-2026, criterio M-029).
- [x] Paro registrado (SEPE) y afiliación a la Seguridad Social (total y extranjeros): publicados en pruebas (02-12-2026); 33 indicadores.
- [ ] Llegadas irregulares: sin vía automática legítima; decidir con el propietario una vía semiautomática.
- [ ] Propietario: cuando se publique en el BOE, anotar en el panel › Legislatura la toma de posesión (y la investidura). Asistente: anotar los resultados oficiales de la Junta Electoral Central cuando se publiquen, con aprobación del propietario.
- [ ] Más adelante: aviso en el panel cuando venza un plazo; mapa de la legislatura y «ver cómo estaba en tal mes» cuando haya evaluaciones.
- [ ] Cuando el Ministerio de Sanidad publique el informe de listas de espera de junio de 2026: descargarlo con autorización del propietario, ejecutar sanidad-extract y cargar.
- [ ] Subir a GitHub los cambios guardados (con autorización del propietario): la carga diaria automática usa el código de GitHub; hasta entonces no actualiza los indicadores añadidos el 02-12-2026.
- [ ] Propietario: descargar los informes de llegadas irregulares de Interior (guía docs/guias/06): el más reciente de 2026 y el de 31 de diciembre de 2021 a 2025, en data/raw/interior/. Después, Claude escribe el lector y lo comprueba.
- [ ] Siguientes estadísticas «movibles» sin API sencilla (requieren conector propio o vía semiautomática): llegadas irregulares (Interior, quincenal), balance de criminalidad (Interior, trimestral). Antes también: listas de espera sanitarias (Ministerio de Sanidad), precio del alquiler (INE), salario medio, delincuencia (Ministerio del Interior), llegadas irregulares (Interior), pensión media (Seguridad Social). Antes: ampliar mucho las estadísticas (desigualdad, educación, sanidad, etc.), ordenadas por las preocupaciones del CIS y la relevancia en el debate (petición del propietario, 01-12-2026). Cada indicador con fuente oficial y aprobación del propietario.

## Para abrir la web al público (Fase 18) — pendiente del propietario
- [x] Turnstile creado y buzón activado en pruebas (01-12-2026).
- [x] Envío de prueba del propietario en el buzón de pruebas: recibido, moderado (spam) y registrado (01-12-2026).
- [ ] Nombre y correo de contacto del titular para el aviso legal y la privacidad (M-022).
- [ ] Revisión de los textos legales por un profesional.
- [ ] Dominio propio (M-021, más adelante) y, con él, Cloudflare Web Analytics sin cookies (M-024) y Access solo en `/admin`.
