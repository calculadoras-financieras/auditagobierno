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
| Dependencias vulnerables | `npm audit` en cada cambio; `.github/dependabot.yml` semanal; versiones fijadas en `package-lock.json`. Avisos y actualizaciones de seguridad de Dependabot: los activa el propietario (tarea del panel «seguridad-github»). |
| Pérdida de datos | D1 Time Travel (restauración a un punto anterior, días limitados en plan gratuito) + copia diaria cifrada en GitHub Actions (T-053, 90 días, con prueba de restauración) + exportación pública abierta (`/datos`). |
| Borrado accidental | Sin borrado físico de datos publicados; `archived_at`. Comandos destructivos solo con autorización expresa. |
| Manipulación del historial | `audit_log` y `observations` de solo inserción (disparadores que impiden UPDATE/DELETE). |
| Errores | Mensajes genéricos al público; detalle solo en registros internos. |

## Protección de datos personales (RGPD / LOPDGDD)

- **Políticos**: se tratan declaraciones públicas de cargos públicos en ejercicio de su actividad pública (interés público / libertad de información). Solo datos relacionados con su actividad política.
- **Ciudadanos (buzón)**: correo opcional, finalidad única (responder), conservación limitada (propuesta: 6 meses), sin cesión a terceros. IP almacenada solo como hash temporal para antispam.
- **Analítica**: ninguna (comprobado el 02-12-2026: no hay ningún script de medición y la CSP lo bloquearía). Sin cookies no técnicas no hace falta aviso de cookies (a confirmar en la revisión legal). Si algún día se activa una analítica, hay que actualizar antes `/privacidad`.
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

## Auditoría integral de seguridad (02-12-2026)

Revisión completa del código, la configuración y la web compilada. Comprobado, sin cambios necesarios:
- **Panel**: autenticación (token de Access verificado: firma RS256, AUD, emisor, caducidad; usuario activo y rol), permisos por
  acción (revisor / editor / admin), protección CSRF en todos los formularios, respuestas `no-store` y `noindex`.
- **Rutas camufladas**: `/%61dmin`, `//admin`, `/./admin`, `/x/../admin`, `/admin/%74areas`… acaban todas en la protección del
  panel (503 sin Access); `/Admin`, `/admin%2F`, `/admin;x` dan 404. Astro normaliza la ruta antes del middleware.
- **Inyección SQL**: consultas con parámetros; los valores de las acciones del panel pasan por `sqlValue()` y las columnas
  dinámicas salen de listas cerradas. **XSS**: todo `set:html` es contenido propio escapado (SVG de gráficas, iconos, JSON con
  `<` escapado). **Descargas** `/datos/…`: nombre validado con lista cerrada.
- **Secretos**: ninguno en el repositorio ni en su historial (la única coincidencia es la clave pública de Turnstile, que es
  pública por diseño). Escaneo de secretos y bloqueo al subir activados en GitHub.
- **GitHub Actions**: acciones fijadas por huella, permisos mínimos, sin `pull_request_target`, solo en el repositorio original.
- **Dependencias**: `npm audit` 0 vulnerabilidades (todas y solo producción).
- **Prueba integral** (`check-site`): 627 páginas y 9 descargas sin problemas; panel en local: 400 pantallas y 1.921 formularios.

Corregido:
1. **Carga de código incompatible con Cloudflare** (`sanidad.ts`, `pensiones.ts`): calculaban al cargarse una ruta de fichero con
   `import.meta.url`, que en Cloudflare Workers puede no existir. En una de las pruebas locales de la web compilada provocó un
   error 500 en `/admin/accion` (los botones del panel); no se volvió a reproducir, pero ahora la ruta solo se calcula fuera de la web.
   Prueba nueva `workers-safe.test.ts` que lo impide en todo el paquete, y `check-site` comprueba que el panel sin acceso
   nunca responde 500.
2. **Comprobación de origen** (`sameOrigin`): una cabecera `Referer` mal formada provocaba un error 500; ahora se rechaza (403).
3. **Turnstile**: además de la respuesta correcta, se comprueba que el desafío se resolvió en esta misma web (recomendación de Cloudflare).
4. **Páginas de error propias** en español (404 y 500): ya no se muestra la página genérica del programa (en inglés).
5. **`/.well-known/security.txt`** (RFC 9116) y **`SECURITY.md`**: cómo avisar en privado de un fallo. Una prueba avisa 30 días antes de que caduque.

Riesgos que quedan (decisión o acción del propietario, todas con tarea en el panel):
- Verificación en dos pasos en GitHub y Cloudflare (tareas «seguridad-2fa-github» y «seguridad-2fa-cloudflare").
- Repositorio público: activar aviso privado de vulnerabilidades, avisos de Dependabot y la regla que impide borrar o reescribir
  `main` (tarea «seguridad-github»). La rama `main` no tiene ninguna protección hoy.
- **Copias de seguridad**: el repositorio es público, así que cualquier persona con cuenta de GitHub puede descargar los ficheros de
  copia (90 días). Están cifrados (AES-256, clave derivada con PBKDF2 de 600.000 iteraciones) y sin la clave no se pueden leer;
  la seguridad depende de que la clave `BACKUP_PASSPHRASE` sea larga y solo la tenga el propietario (guía 04). Alternativa más
  privada: guardarlas en Cloudflare R2 (exige registrar un medio de pago aunque el uso sea gratuito): decisión del propietario.
- Límite de peticiones en el borde (regla gratuita de Cloudflare) cuando exista el dominio público (tarea «limite-peticiones»).
- El token `CLOUDFLARE_API_TOKEN` (D1:Edit) alcanza las dos bases; producción exige `--confirm-production`.

## Auditoría de seguridad (23-12-2026)

**¿Puede alguien editar la web?** Con lo revisado, no sin entrar en la cuenta de Cloudflare o de GitHub del propietario: el panel exige
Cloudflare Access y además comprueba el usuario y su permiso. El punto más delicado son, por tanto, esas dos cuentas.
No se ha encontrado ningún problema crítico en el código. Corregido (en local, pendiente de publicar):
1. **Agotar el cupo gratuito de la base de datos** (importante): añadiendo parámetros inventados a una dirección (`/?x=1`, `/?x=2`…) se
   evitaba la caché y cada visita leía entre 8.000 y 14.000 filas; unos cientos de visitas dejaban la web sin datos hasta el día siguiente.
   Ahora se redirige a la dirección limpia sin tocar la base (`lib/page-cache.ts`) y las consultas grandes se guardan un minuto
   en memoria (`lib/memo.ts`). El riesgo se reduce, no desaparece: hace falta la regla de límite de peticiones con el dominio propio.
2. **Texto ajeno en el buzón**: `/buzon?motivo=…` mostraba cualquier texto de la dirección. Ahora solo avisos de una lista cerrada.
3. **Dependencias**: 6 avisos (2 altos) en herramientas de compilación; ahora 0. Hacían fallar «Comprobaciones» en GitHub.
4. **Buzón**: se rechazan envíos sin tamaño declarado o demasiado grandes.

Lo nuevo se ha hecho con las mismas reglas: las imágenes escapan todo el texto y solo usan datos publicados; compartir no carga nada
de las redes sociales; las noticias solo admiten enlaces `https`, y la propia base de datos impide publicarlas sin un editor.

Pendiente del propietario: sacar de la carpeta del proyecto los ficheros con claves de recuperación; verificación en dos pasos en GitHub
y Cloudflare; proteger la rama `main`; límite de peticiones cuando haya dominio.
