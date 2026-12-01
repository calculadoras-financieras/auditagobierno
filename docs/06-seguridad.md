# 06 · Seguridad y protección de datos

| Riesgo | Medida |
|---|---|
| Acceso no autorizado al panel | Cloudflare Access delante de `/admin` (login por correo con código de un solo uso o proveedor de identidad). El Worker verifica además el token JWT de Access y el rol del usuario en la tabla `users`. |
| Escalada de permisos | Roles: `revisor` (proponer), `editor` (aprobar/publicar), `admin` (usuarios y configuración). Comprobación en servidor en cada acción. |
| Secretos expuestos | Claves solo en **Cloudflare Secrets** y **GitHub Secrets**. `.gitignore` bloquea `.env`, `.dev.vars`, `*.pem`. Escaneo de secretos de GitHub activado. |
| Inyección SQL | Solo consultas parametrizadas (`prepare().bind()`), nunca concatenación. |
| XSS | Astro escapa por defecto; prohibido `set:html` con datos externos; cabecera Content-Security-Policy estricta. |
| CSRF en el panel | Cookies `SameSite=Strict` + comprobación de origen en peticiones de escritura. |
| Spam en el buzón | Turnstile + límite de envíos por IP (hash temporal) + longitud máxima + moderación manual. |
| Contenido malicioso en documentos descargados | Se procesan como texto; nunca se ejecutan; tamaño máximo; tipos MIME permitidos. |
| Dependencias vulnerables | `npm audit` en cada cambio; Dependabot semanal; versiones fijadas en `package-lock.json`. |
| Pérdida de datos | D1 Time Travel (restauración a un punto anterior, días limitados en plan gratuito) + exportación diaria a R2 + exportación pública abierta. |
| Borrado accidental | Sin borrado físico de datos publicados; `archived_at`. Comandos destructivos solo con autorización expresa. |
| Manipulación del historial | `audit_log` y `observations` de solo inserción (disparadores que impiden UPDATE/DELETE). |
| Errores | Mensajes genéricos al público; detalle solo en registros internos. |

## Protección de datos personales (RGPD / LOPDGDD)

- **Políticos**: se tratan declaraciones públicas de cargos públicos en ejercicio de su actividad pública (interés público / libertad de información). Solo datos relacionados con su actividad política.
- **Ciudadanos (buzón)**: correo opcional, finalidad única (responder), conservación limitada (propuesta: 6 meses), sin cesión a terceros. IP almacenada solo como hash temporal para antispam.
- **Analítica**: Cloudflare Web Analytics (sin cookies). Si no se usan cookies no técnicas, no es necesario banner de consentimiento (a confirmar en revisión legal).
- Registro de actividades de tratamiento sencillo en `docs/legal/` antes del lanzamiento.

## Estado real (01-12-2026)
- **Claves**: la única clave de servicio es `CLOUDFLARE_API_TOKEN` (permiso D1:Edit) como secreto de GitHub; nunca en el repositorio ni en la conversación. Riesgo conocido: D1:Edit alcanza las dos bases (pruebas y producción); las tareas solo usan pruebas y producción exige `--confirm-production`.
- **Flujos de GitHub**: acciones fijadas por huella (SHA), permisos mínimos (`contents: read`; `write` solo para guardar el informe mensual), solo se ejecutan en el repositorio original (no en copias).
- **Panel privado y Cloudflare Access**: pendientes (Fase 6). Hasta entonces, las aprobaciones se registran con scripts tras la conformidad del propietario.
- **Copias**: Time Travel de D1 comprobado en la base de pruebas. Copia externa pendiente de decisión.
- **Datos personales**: la base solo contiene el usuario del propietario con su correo privado de GitHub; el buzón (Fase 15) aún no existe.
- **Panel (Fase 6, 01-12-2026)**: Cloudflare Access en el borde + verificación propia del token de Access (firma RS256 con las claves del equipo, AUD, emisor, caducidad) + usuario activo y rol en `users`. Sin Access configurado responde 503. Formularios POST con comprobación de origen. Respuestas del panel con `no-store` y `noindex`. Atajo de desarrollo (`ADMIN_DEV_EMAIL` en `.dev.vars`, no versionado) solo con `astro dev` y en `localhost`.
- **Access activo (01-12-2026)**: Zero Trust Free; política «Cloudflare account»; sesión 24 h; toda la web de pruebas exige inicio de sesión. Facturación: solo planes gratuitos; el propietario usa una tarjeta virtual con saldo mínimo como protección adicional frente a cargos.
