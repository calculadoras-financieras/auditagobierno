# Guía 03 · Activar Cloudflare Access para el panel privado

El panel (`/admin`) exige dos cosas: iniciar sesión con **Cloudflare Access** (te envía un código a tu correo) y que tu
correo figure como usuario activo en la base de datos (ya hecho para el propietario). Mientras Access no esté
activado, el panel responde «El panel aún no está configurado» y nadie puede entrar.

> **Efecto importante:** en la web de pruebas Cloudflare protege el Worker completo, así que **toda la web de pruebas**
> pedirá iniciar sesión, no solo el panel. Es aceptable en un entorno de pruebas. En la web pública definitiva
> (dominio propio, Fase 18) solo se protegerá `/admin`.

Pasos según la documentación oficial de Cloudflare (noviembre de 2026). Si una pantalla no coincide, envíe una captura.

## A. Requisito previo: Zero Trust (hecho el 01-12-2026)
Registro en Cloudflare Zero Trust con el plan **Free** (0 $, hasta 50 usuarios).

## B. Proteger la web de pruebas
1. Entre en **https://dash.cloudflare.com** → menú izquierdo **Workers & Pages**.
2. Pulse **auditagobierno-staging**.
3. Pestaña **Access** (no «Settings»).
4. Pulse **Protect this Worker behind Access**.
5. Elija **All traffic**.
6. En **Authentication policy** elija **Cloudflare account** (solo podrán entrar los miembros de su cuenta de Cloudflare, es decir, usted).
7. Deje la duración de sesión por defecto y pulse **Apply Access**.

## C. Los dos datos técnicos (los obtiene Claude)
En cuanto la web quede protegida, Claude puede leer automáticamente el **dominio del equipo** y la **etiqueta AUD**
de la propia página de inicio de sesión. Si hiciera falta buscarlos a mano:
- **AUD**: **Zero Trust** → **Access controls** (o **Access**) → **Applications** → la aplicación del Worker → **Edit** → **Additional settings** → **Application Audience (AUD) Tag**.
- **JWKS URL**: `https://<nombre-del-equipo>.cloudflareaccess.com/cdn-cgi/access/certs`.

✅ Después: Claude configura los datos, vuelve a publicar la web de pruebas y usted entra en
`https://auditagobierno-staging.ag-web.workers.dev/admin` con el código que reciba en su correo.
