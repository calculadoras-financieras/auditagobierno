# Hoja de ruta

Detalle de dependencias, riesgos y costes: `docs/09-plan-desarrollo.md`.

| Fase | Nombre | Estado |
|---|---|---|
| 0 | Auditoría del entorno y preparación | ✅ Completada (30-11-2026) |
| 1 | Especificaciones funcionales y metodología | ✅ Aprobada (30-11-2026), con puntos abiertos en TODO |
| 2 | Arquitectura técnica | ✅ Aprobada (30-11-2026) |
| 3 | Diseño de base de datos (migraciones) | ✅ Completada y probada (30-11-2026) |
| 4 | Estructura inicial de la aplicación | ✅ Completada y probada (30-11-2026): local, CI en GitHub, D1 remotas y web de pruebas |
| 5 | Diseño visual del portal | ✅ Completada y validada por el propietario (01-12-2026); portada con la lista completa del CIS publicada en pruebas |
| 6 | Panel privado de administración | ✅ Completada y probada (01-12-2026): panel abierto en la web de pruebas tras Cloudflare Access; el propietario ha entrado |
| 7 | Sistema de compromisos | ✅ Completada y probada (30-11-2026): lote 1 de 20 compromisos aprobado por el propietario y publicado en la web de pruebas |
| 8 | Evidencias y documentación | ✅ Completada y probada (30-11-2026): 2 evidencias aprobadas (programas oficiales con huella y copia archivada) |
| 9 | Conectores INE, Eurostat y BOE | ✅ Completada y probada (30-11-2026): 3 conectores, 6 series verificadas, pruebas con datos reales y prueba en vivo · aún no escriben en la base de datos (Fase 10) |
| 10 | Motor de indicadores y estadísticas (+ metodologías de evaluación del lote 1, aprobadas 01-12-2026) | ✅ Completada y probada (30-11-2026): 6 fichas aprobadas, 422 datos oficiales en la base de pruebas · la captura aún es manual (se automatiza en la Fase 16) |
| 11 | Gráficas e históricos | ✅ Completada y probada (30-11-2026): páginas de indicadores con gráficas accesibles, comparación INE/Eurostat, versión móvil · publicada en la web de pruebas |
| — | **MVP en preproducción** | Objetivo: antes de la toma de posesión del nuevo Gobierno |
| 12 | Comparador PP y Vox | ✅ Completada, aprobada y publicada en pruebas (01-12-2026) |
| 13 | Investigador automático de compromisos | 🔶 Buscador por reglas hecho; todas las frases clasificadas y 438 promesas publicadas (02-12-2026). Vigilancia diaria del BOE y del Consejo de Ministros hecha; las webs de los partidos y del Congreso no se vigilan (bloqueos y trato desigual, T-058) |
| 14 | Bandeja de revisión humana | ✅ Hecha y usada (02-12-2026): 0 frases sin clasificar, 3 dudosas para el propietario |
| 15 | Buzón ciudadano | ✅ Completada y comprobada por el propietario en pruebas (01-12-2026) |
| 16 | Automatizaciones programadas | ✅ Hechas y probadas a mano en GitHub; control de actualización propio por estadística (02-12-2026); ejecutándose solas desde el 02-12-2026. 50 estadísticas, la última la pensión media (actualización semanal; primera ejecución desde GitHub el 03-12-2026) |
| 17 | Seguridad y pruebas integrales | ✅ CSP, cabeceras, recorrido completo (también del panel en local), auditoría de citas (710/710), prueba de carga sin errores y optimización (T-059). Solo queda que el propietario recorra el panel con su sesión en la web de pruebas |
| — | Evaluación de promesas (T-057) | ✅ Sistema hecho y publicado en pruebas (02-12-2026); empieza con la toma de posesión |
| — | Vista sencilla, imágenes para compartir y noticias (T-067, T-068, M-037) | 🔶 Publicado en pruebas (24-12-2026); falta que el propietario lo valide |
| 18 | Despliegue público | ⏳ Pendiente (requiere autorización, dominio y datos legales del propietario) · plan de lanzamiento a coste cero y kit de marca propuestos (docs/16 y 17, 02-12-2026); caché, icono, vista previa, RSS, prensa y preguntas frecuentes hechos en local |
| 19 | Monitorización y mantenimiento | ✅ Registro de datos, tareas del propietario, avisos en el panel y guía 07 de avisos por correo (el propietario solo tiene que activarlos) |
| 20 | Agentes (parte, analista, verificador, director) | ✅ Pasos A–C construidos y probados (25-12-2026, T-073); el paso D, al abrir la web |
