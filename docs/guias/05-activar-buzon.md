# Guía 05 · Activar el buzón ciudadano (protección antispam Turnstile)

El buzón (`/buzon`) está publicado pero **cerrado** hasta que exista la protección contra envíos automáticos de Cloudflare
(Turnstile, **gratuita**). Necesita dos claves: una **pública** (se la puede decir a Claude) y una **secreta** (no se la diga a
nadie; la guarda usted directamente en Cloudflare). Unos 5 minutos.

## A. Crear la protección
1. Entre en **https://dash.cloudflare.com** con su cuenta.
2. En el menú de la izquierda busque **Turnstile** (si no lo ve, use el buscador de arriba y escriba «Turnstile»).
3. Pulse **Add widget** (Añadir).
4. **Widget name**: `AuditaGobierno buzón`.
5. **Hostname**: pulse **Add hostnames** y escriba `auditagobierno-staging.ag-web.workers.dev`. Pulse **Add**.
6. **Widget Mode**: deje **Managed** (recomendado).
7. Pulse **Create**. Aparecen dos claves: **Site Key** y **Secret Key**.

## B. La clave pública (Site Key)
Cópiela y envíesela a Claude en el chat. Es pública: aparece en la propia página del buzón.

## C. La clave secreta (Secret Key) — no la envíe por el chat
1. En el menú de la izquierda: **Workers & Pages** → pulse **auditagobierno-staging**.
2. Pestaña **Settings** → apartado **Variables and Secrets** → **Add**.
3. **Type**: elija **Secret**. **Variable name**: `TURNSTILE_SECRET` (exactamente así).
4. **Value**: pegue la **Secret Key**. Pulse **Deploy** (o **Save**).

## D. Comprobar
Cuando Claude publique la versión con la clave pública, abra `/buzon` en la web de pruebas: debe verse el formulario con una
casilla de verificación de Cloudflare. Envíe un mensaje de prueba y compruebe que aparece en el panel, en **Buzón**.

Cuando exista el dominio definitivo (Fase 18) habrá que añadirlo también en **Hostname** (paso A.5).
