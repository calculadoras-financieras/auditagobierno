# 06 · Seguridad y protección de datos

| Riesgo | Medida |
|---|---|
| Acceso no autorizado al panel | Cloudflare Access delante de `/admin` (login por correo con código de un solo uso o proveedor de identidad). El Worker verifica además el token JWT de Access y el rol del usuario en la tabla `users`. |
| Escalada de permisos | Roles: `revisor` (proponer), `editor` (aprobar/publicar), `admin` (usuarios y configuración). Comprobación en servidor en cada acción. |
| Secretos expuestos | Claves solo en **Cloudflare Secrets** y **GitHub Secrets**. `.gitignore` bloquea `.env`, `.dev.vars`, `*.pem`. Escaneo de secretos de GitHub activado. |
| Inyección SQL | Consultas parametrizadas (`prepare().bind()`) en la web; en las acciones del panel y los scripts, valores escapados con `sqlValue()` (texto entrecomillado y escapado, números comprobados, sin caracteres de control) e identificadores validados con `sqlIdent()`. Nunca se concatena texto del usuario sin pasar por ellos. |
| XSS | Astro escapa por defecto; `set:html` solo con contenido propio (SVG generado por el servidor, scripts propios); CSP con huellas: solo se ejecutan los scripts de la propia web (Fase 17). |
| CSRF en el panel | La web no crea cookies propias; la sesión es la de Cloudflare Access. Toda acción de escritura comprueba que el formulario viene de la propia web (cabecera `Origin`). La tecla Intro no envía formularios de acción (T-050). |
| Spam en el buzón | Turnstile + límite de envíos por IP (hash temporal) + longitud máxima + moderación manual. |
| Contenido malicioso en documentos descargados | Se procesan como texto; nunca se ejecutan; tamaño máximo; tipos MIME permitidos. |
| Dependencias vulnerables | `npm audit` en cada cambio; Dependabot semanal; versiones fijadas en `package-lock.json`. |
| Pérdida de datos | D1 Time Travel (restauración a un punto anterior, días limitados en plan gratuito) + copia diaria cifrada en GitHub Actions (T-053, 90 días, con prueba de restauración) + exportación pública abierta (`/datos`). |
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
- **Panel privado y Cloudflare Access**: activos en la web de pruebas (Fase 6): Access delante de toda la web de pruebas, verificación propia del token y del usuario, roles y registro de cada acción.
- **Copias**: Time Travel de D1 comprobado en la base de pruebas. Copia externa diaria cifrada en GitHub Actions (T-053, `copia-seguridad.yml`, 90 días), probada en local; se activa cuando el propietario cree el secreto `BACKUP_PASSPHRASE` (guía 04).
- **Datos personales**: la base solo contiene el usuario del propietario con su correo privado de GitHub; el buzón (Fase 15) aún no existe.
- **Panel (Fase 6, 01-12-2026)**: Cloudflare Access en el borde + verificación propia del token de Access (firma RS256 con las claves del equipo, AUD, emisor, caducidad) + usuario activo y rol en `users`. Sin Access configurado responde 503. Formularios POST con comprobación de origen. Respuestas del panel con `no-store` y `noindex`. Atajo de desarrollo (`ADMIN_DEV_EMAIL` en `.dev.vars`, no versionado) solo con `astro dev` y en `localhost`.
- **Access activo (01-12-2026)**: Zero Trust Free; política «Cloudflare account»; sesión 24 h; toda la web de pruebas exige inicio de sesión. Facturación: solo planes gratuitos; el propietario usa una tarjeta virtual con saldo mínimo como protección adicional frente a cargos.
- **Fase 17 (01-12-2026, autorizada y publicada en la web de pruebas)**:
  - **CSP con huellas** (`security.csp` de Astro): cada página lleva la lista exacta de scripts y estilos permitidos;
    nuestros dos scripts en línea (modo claro/oscuro) viven en `apps/web/src/inline/` y su huella se calcula al compilar.
    Los atributos `style="…"` se permiten solo como atributos (anchos de barras y colores de estado).
    Los formularios solo pueden enviarse a la propia web o al inicio de sesión de Cloudflare Access (por si la sesión caduca).
  - **Cabeceras** en todas las respuestas (`apps/web/src/lib/security-headers.ts`): sin marcos de otras webs
    (`frame-ancestors 'none'`, `X-Frame-Options: DENY`), `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
    `Permissions-Policy` (sin cámara, micrófono, ubicación, pagos ni USB), `Cross-Origin-Opener-Policy: same-origin` y HSTS de un año.
  - **Prueba integral** `npm run check-site -w @ag/web -- --url <web compilada>`: recorre todas las páginas públicas y las
    descargas siguiendo los enlaces y comprueba estado, cabeceras, CSP, aviso de independencia, enlaces rotos, restos de
    errores («undefined», «NaN») y que `/admin` no se abre sin acceso. Resultado: 57 páginas y 8 descargas sin problemas.
    Con `--admin` (solo en el ordenador de desarrollo) recorre además todo el panel sin enviar nada: 128 pantallas y 1.717
    formularios correctos; `/admin/accion` rechaza formularios de otra web (403) y peticiones GET (405).
  - `npm audit` (dependencias de producción): 0 vulnerabilidades.
