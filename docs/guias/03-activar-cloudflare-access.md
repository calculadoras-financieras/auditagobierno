# Guía 03 · Activar Cloudflare Access para el panel privado

El panel (`/admin`) exige dos cosas: iniciar sesión con **Cloudflare Access** (te envía un código a tu correo) y que tu
correo figure como usuario activo en la base de datos. Mientras Access no esté activado, el panel responde
«El panel aún no está configurado» y nadie puede entrar.

Tiempo: 10 minutos. Coste: plan gratuito de Cloudflare Zero Trust (hasta 50 usuarios).

> **Efecto importante:** en la web de pruebas (`*.workers.dev`) Cloudflare protege la dirección completa, así que
> **toda la web de pruebas** pedirá iniciar sesión, no solo el panel. Es aceptable porque es un entorno de pruebas.
> En la web pública definitiva (con dominio propio, Fase 18) solo se protegerá `/admin`.

> Cloudflare cambia sus pantallas a menudo. Si algo no coincide, **envíe una captura** y le indico qué pulsar.

## A. Activar Access en la web de pruebas
1. Entre en **https://dash.cloudflare.com**.
2. Menú izquierdo: **Workers & Pages** (puede llamarse **Compute**) → pulse **auditagobierno-staging**.
3. Pestaña **Settings** (Configuración) → sección **Domains & Routes**.
4. En la fila **workers.dev**, abra el menú (⋯ o un interruptor) y elija **Enable Cloudflare Access** (Activar Cloudflare Access).
5. Si le pide **configurar Zero Trust** por primera vez:
   - **Team name** (nombre del equipo): escriba por ejemplo `auditagobierno` (si está ocupado, otro parecido).
   - Plan: elija **Free** (0 $).
   - ⚠️ Si le pide **una tarjeta o un método de pago**, **pare** y dígamelo: es una decisión de gasto que debe tomar usted.
6. Al terminar, Cloudflare muestra dos datos. **Cópielos y péguelos en el chat** (no son secretos):
   - **Application Audience (AUD) Tag**: una línea larga de letras y números.
   - **JWKS URL**: algo como `https://su-equipo.cloudflareaccess.com/cdn-cgi/access/certs`.

## B. Comprobar quién puede entrar
1. Vaya a **https://one.dash.cloudflare.com** → **Access** → **Applications** → la aplicación de `auditagobierno-staging`.
2. En **Policies**, compruebe que la regla incluye **su correo** (y solo los que usted quiera).

## C. Decirme su correo de inicio de sesión
Escriba en el chat el correo con el que entrará. Lo pondré en su usuario del panel (hoy tiene un correo provisional).

✅ Después: Claude configura los dos datos en la web de pruebas, la vuelve a publicar y usted entra en
`https://auditagobierno-staging.ag-web.workers.dev/admin` con el código que le llegue por correo.
