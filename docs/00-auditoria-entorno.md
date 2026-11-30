# 00 · Auditoría inicial del entorno

Fecha de la auditoría: **30-11-2026**. Equipo: Windows 11 Pro (10.0.26300).

## 1. Carpeta de trabajo

| Comprobación | Resultado |
|---|---|
| Ruta | `C:\Users\Usuario\Desktop\AuditaGobierno` |
| Contenido previo | Vacía (proyecto nuevo) |
| Permiso de escritura | OK (prueba de creación y borrado de archivo) |
| Repositorio Git | No existía. Se inicializa en local (sin publicar nada). |
| Espacio en disco C: | 884 GB libres |

## 2. Herramientas instaladas

| Herramienta | Versión | Estado | Uso en el proyecto |
|---|---|---|---|
| Git | 2.53.0 | ✅ Instalado, nombre y correo configurados | Control de versiones |
| Node.js | 24.14.0 | ✅ | Astro, TypeScript, scripts |
| npm | 11.9.0 | ✅ | Gestor de paquetes (suficiente; no hace falta pnpm) |
| Wrangler (Cloudflare) | 4.76.0 | ✅ instalado · ⚠️ **sin sesión iniciada** | Despliegue, D1, Cron |
| GitHub CLI (`gh`) | 2.90.0 | ✅ instalado · ⚠️ **sin sesión iniciada** | Crear repositorio, Actions |
| Python | 3.14.3 | ✅ | Scripts auxiliares (opcional) |
| VS Code | 1.118.0 | ✅ | Ver archivos (opcional) |
| winget | 1.29 | ✅ | Instalar software si hiciera falta |
| curl | 8.18 | ✅ | Pruebas de APIs |

**Conclusión:** no falta ninguna instalación. Solo faltan **dos inicios de sesión** (GitHub y Cloudflare), que se harán cuando lleguemos a la fase que los necesita, con instrucciones paso a paso.

## 3. Claude Code en Windows

Funciona correctamente: se han ejecutado comandos de terminal (Git Bash y PowerShell), lectura/escritura de archivos y consultas a Internet.

## 4. Conectividad con fuentes (pruebas reales del 30-11-2026)

| Fuente | Prueba | Resultado |
|---|---|---|
| INE (API Tempus3 JSON) | `OPERACIONES_DISPONIBLES`, `DATOS_SERIE`, `DATOS_TABLA` | ✅ 200, JSON |
| Eurostat (API JSON-stat 2.0) | `une_rt_m` España | ✅ 200, JSON |
| BOE (API datos abiertos) | Sumario 27-11-2026 y legislación consolidada | ✅ 200, JSON |
| Banco de España (API estadísticas) | Petición de series | ✅ 200 (respuesta comprimida, requiere descompresión) |
| datos.gob.es (API catálogo) | Búsqueda de conjuntos | ✅ 200, JSON |
| La Moncloa (RSS) | Feed RSS | ✅ 200, RSS |
| Congreso de los Diputados | Portal de datos abiertos | ⚠️ **403** a clientes automáticos (cortafuegos) |
| Ministerio del Interior (resultados electorales) | Portal infoelectoral | ⚠️ **403** a clientes automáticos |
| Senado | Datos abiertos | ⚠️ 500 en la prueba |
| PP (pp.es) | Web, robots.txt, sitemap WordPress | ✅ robots.txt permite el acceso; sitemap disponible; sin RSS en `/feed` |
| Vox (voxespana.es) | Web | ⚠️ 403 en portada; ✅ API pública WordPress (`/wp-json/wp/v2/posts`) responde; robots.txt permite el acceso general |
| YouTube Data API | Sin clave | 403 (esperado: requiere clave gratuita de Google) |

## 5. Hallazgos relevantes

1. **Cambio de base del IPC.** Las series IPC base 2021 de la API del INE terminan en diciembre de 2025; desde 2026 hay tablas nuevas (p. ej. tabla 76125 "ECOICOP ver.2"). Consecuencia: los códigos de serie cambian con los cambios de base, y el sistema debe guardar **enlaces entre series** documentados en lugar de suponer códigos fijos.
2. **Congreso e Interior bloquean clientes automáticos.** Habrá que estudiar descargas directas de ficheros, horarios, o solicitar acceso. No se forzará el bloqueo.
3. **Vox bloquea la portada a robots pero ofrece API pública de WordPress.** Se usará solo con frecuencia baja y respetando robots.txt.
4. **Contexto político.** Según la prensa, se celebraron elecciones generales el **29-11-2026** (ayer). Los resultados oficiales y la investidura **no están verificados** en este momento. Ver `04-metodologia.md` §10.
5. **Dominios.** `auditagobierno.es` y `auditagobierno.com` no tienen registros DNS. Esto *sugiere* que están libres, pero **no lo confirma**: hay que comprobarlo en un registrador. No se ha comprado nada.

## 6. Necesidades detectadas (acciones del propietario, cuando toque)

| Necesidad | Cuándo | Coste |
|---|---|---|
| Cuenta de GitHub + iniciar sesión en `gh` | Fase 4 | Gratis |
| Cuenta de Cloudflare + iniciar sesión en Wrangler | Fase 4 | Gratis |
| Decidir repositorio público o privado | Fase 4 | Gratis en ambos casos |
| Clave gratuita de YouTube Data API (Google Cloud) | Fase 13 | Gratis (cuota diaria) |
| Clave de la API de Anthropic con límite de gasto | Fase 13 (solo si se autoriza) | De pago por uso — ver presupuesto |
| Registro de dominio | Fase 18 | De pago — requiere autorización |
