# Guía 02 · Clave de Cloudflare para las automatizaciones

Las tareas diarias y mensuales se ejecutan en GitHub (aunque su ordenador esté apagado). Para escribir en la base de
datos necesitan una **clave de acceso (API token)** de Cloudflare con el **mínimo permiso posible**: editar bases D1.
Tiempo: 5 minutos. Coste: 0 €.

> La clave **nunca** se escribe en el chat ni en un archivo. Se pega solo en la terminal, donde queda guardada
> cifrada como "secreto" de GitHub. Ni siquiera GitHub permite volver a verla.

## A. Crear la clave en Cloudflare

1. Entre en **https://dash.cloudflare.com/profile/api-tokens** (inicie sesión si se lo pide).
2. Pulse **Create Token**.
3. Abajo del todo, en **Custom token**, pulse **Get started**.
4. **Token name**: escriba `AuditaGobierno - automatizaciones GitHub`.
5. **Permissions**: en las tres casillas elija **Account** → **D1** → **Edit**. No añada ningún otro permiso.
6. **Account Resources**: deje **Include** y elija su cuenta.
7. (Recomendado) **TTL**: puede dejarlo sin fecha de caducidad o poner una (por ejemplo, 1 año; entonces habrá que renovarla).
8. Pulse **Continue to summary** → comprobará que solo dice **D1: Edit** → pulse **Create Token**.
9. Aparecerá la clave (una línea larga de letras y números). Pulse **Copy**. **No la cierre todavía** y no la pegue en ningún otro sitio.

## B. Guardarla como secreto de GitHub (lo prepara Claude)

1. Escriba "clave creada" en el chat (sin pegar la clave).
2. Claude abrirá una pestaña en el panel **Terminal** con el texto `? Paste your secret`.
3. Haga clic en esa pestaña, **pegue la clave** (Ctrl+V o clic derecho) y pulse **Enter**. No se verá nada al pegar: es normal.
4. Debe aparecer `✓ Set Actions secret CLOUDFLARE_API_TOKEN`.

✅ Después Claude lanzará una ejecución de prueba y le confirmará el resultado.

❌ Si se equivoca o la clave se ve en algún sitio por error: vuelva a **https://dash.cloudflare.com/profile/api-tokens**, pulse los tres puntos de la clave → **Delete**, y cree una nueva.

## Qué puede hacer esta clave (y qué no)
- **Puede**: leer y escribir en las bases de datos D1 de su cuenta (pruebas y producción).
- **No puede**: publicar webs, tocar dominios, ver pagos ni cambiar la configuración de la cuenta.
- Las tareas programadas solo escriben en la base de **pruebas**; usar producción exige una orden expresa (`--confirm-production`).
