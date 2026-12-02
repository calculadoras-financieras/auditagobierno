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
| 13 | Investigador automático de compromisos | 🔶 Buscador por reglas hecho; todas las frases clasificadas y 419 promesas publicadas (02-12-2026). Falta vigilar documentos nuevos (en curso: Consejo de Ministros) |
| 14 | Bandeja de revisión humana | ✅ Hecha y usada (02-12-2026): 0 frases sin clasificar, 3 dudosas para el propietario |
| 15 | Buzón ciudadano | ✅ Completada y comprobada por el propietario en pruebas (01-12-2026) |
| 16 | Automatizaciones programadas | ✅ Hechas y probadas a mano en GitHub; control de actualización propio por estadística (02-12-2026). ⚠ Los horarios de GitHub aún no se han disparado solos (comprobación el 03-12-2026) |
| 17 | Seguridad y pruebas integrales | 🔶 CSP, cabeceras, recorrido completo y aviso de dependencias corregido; faltan pruebas del panel con sesión y de carga |
| — | Evaluación de promesas (T-057) | ✅ Sistema hecho y publicado en pruebas (02-12-2026); empieza con la toma de posesión |
| 18 | Despliegue público | ⏳ Pendiente (requiere autorización, dominio y datos legales del propietario) |
| 19 | Monitorización y mantenimiento | 🔶 Registro de datos y tareas del propietario en el panel (02-12-2026); faltan avisos al propietario cuando algo falle |
