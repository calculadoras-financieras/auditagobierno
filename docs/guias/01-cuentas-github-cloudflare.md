# Guía 01 · Crear las cuentas de GitHub y Cloudflare

Tiempo estimado: 20–30 minutos. Coste: **0 €**. No hace falta tarjeta.
Haz las partes A y B a tu ritmo. Cuando termines cada una, escríbeme "listo" y yo haré la conexión técnica (partes C y D) contigo.

> Nunca me escribas contraseñas ni códigos en el chat. Los inicios de sesión se hacen siempre en tu navegador.

---

## A. Cuenta de GitHub (donde se guarda el código)

1. Abre el navegador y entra en **https://github.com/signup**
2. Escribe tu **correo electrónico** y pulsa **Continue**.
3. Crea una **contraseña** segura (mínimo 15 caracteres, o 8 con número y minúscula) y pulsa **Continue**.
4. Elige un **nombre de usuario**. Será público y aparecerá en la dirección del proyecto (`github.com/tu-usuario/auditagobierno`). Puede ser tu nombre o algo neutro.
5. Resuelve la verificación que te pida GitHub (es para comprobar que eres una persona; tienes que hacerla tú).
6. GitHub te enviará un **código por correo**. Escríbelo en la página.
7. Si te pregunta por un plan, elige **Free** (gratuito).

### A.1 Activar la verificación en dos pasos (muy recomendable)
1. Arriba a la derecha, pulsa tu foto → **Settings**.
2. En el menú de la izquierda: **Password and authentication**.
3. Pulsa **Enable two-factor authentication** y sigue los pasos con una app de autenticación del móvil (Google Authenticator, Microsoft Authenticator…).
4. **Guarda los códigos de recuperación** que te muestra en un lugar seguro (por ejemplo, impresos).

### A.2 Ocultar tu correo en el código público (importante, el repositorio será público)
1. **Settings** → **Emails**.
2. Marca **Keep my email addresses private**.
3. Copia la dirección que aparece del tipo `12345678+usuario@users.noreply.github.com` y **pégamela en el chat** (no es secreta: está hecha para ser pública). La usaré como autor de los cambios para que tu correo personal no aparezca.

✅ Resultado esperado: puedes entrar en https://github.com con tu usuario.
❌ Si no te llega el código por correo: revisa la carpeta de spam o pulsa "Resend code".

---

## B. Cuenta de Cloudflare (donde vivirá la web y la base de datos)

1. Entra en **https://dash.cloudflare.com/sign-up**
2. Escribe tu **correo** y una **contraseña**, y pulsa **Sign up**.
3. Abre el correo de Cloudflare y pulsa el enlace de **verificación**.
4. Si te ofrece planes o añadir un dominio, **sáltalo** (pulsa "Skip" o vuelve al inicio). No añadas ningún método de pago.

### B.1 Verificación en dos pasos
1. Arriba a la derecha, icono de persona → **Profile** → **Authentication**.
2. **Two-Factor Authentication** → actívala con tu app del móvil y guarda los códigos de recuperación.

✅ Resultado esperado: ves el panel de Cloudflare ("Account Home").
❌ Si el enlace de verificación caduca: entra en el panel y pulsa "Resend verification email".

---

## C. Conectar GitHub con este ordenador (lo hacemos juntos)

Cuando me digas "listo GitHub":
1. Yo ejecutaré el inicio de sesión en la terminal de la app.
2. Aparecerá un **código de 8 caracteres** (por ejemplo `ABCD-1234`) y se abrirá el navegador en `github.com/login/device`.
3. Escribe ese código en la página y pulsa **Continue** → **Authorize GitHub CLI**.
4. Verás "Congratulations, you're all set!". Ya está.

## D. Conectar Cloudflare con este ordenador (lo hacemos juntos)

Cuando me digas "listo Cloudflare":
1. Yo ejecutaré el inicio de sesión; se abrirá el navegador en Cloudflare.
2. Revisa los permisos que pide "Wrangler" y pulsa **Allow**.
3. Verás "You have granted authorization to Wrangler". Ya está.

---

## Qué NO haré sin preguntarte antes
- Crear el repositorio público en GitHub y subir el código.
- Crear las bases de datos en Cloudflare.
- Publicar la web (aunque sea en una dirección de pruebas).
