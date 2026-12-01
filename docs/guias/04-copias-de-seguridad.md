# Guía 04 · Copias de seguridad diarias (cifradas)

Cada madrugada (03:30 UTC) GitHub hace una copia de la base de datos de **pruebas**, la comprueba (que se puede
descifrar y restaurar), la **cifra** y la guarda 90 días. Va cifrada porque el repositorio es público: sin cifrar,
cualquiera con cuenta de GitHub podría descargarla (contiene, por ejemplo, el correo de los usuarios del panel).

Para cifrar hace falta una **clave** que solo conoce usted. Sin ella **no se puede recuperar ninguna copia**, así que
guárdela en un lugar seguro (un gestor de contraseñas, o en papel en un sitio seguro).

## A. Crear la clave (una sola vez, unos 5 minutos)
1. Invente una frase larga que no use en ningún otro sitio, de **al menos 20 caracteres** (mejor 30 o más).
   Por ejemplo, seis palabras al azar separadas por guiones. **No se la diga a nadie, tampoco a Claude.**
2. Guárdela en su gestor de contraseñas con el nombre «AuditaGobierno – clave de copias».
3. Entre en **https://github.com/calculadoras-financieras/auditagobierno** con su cuenta.
4. Pulse **Settings** (arriba, a la derecha de la fila de pestañas).
5. En el menú de la izquierda: **Secrets and variables** → **Actions**.
6. Pulse el botón verde **New repository secret**.
7. En **Name** escriba exactamente: `BACKUP_PASSPHRASE`
8. En **Secret** pegue la frase del paso 1.
9. Pulse **Add secret**. Debe aparecer `BACKUP_PASSPHRASE` en la lista (GitHub no vuelve a mostrar su contenido).

## B. Probarla (2 minutos)
1. En el repositorio, pestaña **Actions** → en la izquierda **Copia de seguridad** → botón **Run workflow** → **Run workflow**.
2. Espere 2–3 minutos y recargue: debe aparecer con un círculo **verde**.
3. Si sale **rojo** con el mensaje «Falta el secreto BACKUP_PASSPHRASE…», repita el apartado A (nombre exacto, 20 caracteres o más).
4. Avise a Claude: comprobará el resultado.

## C. Restaurar una copia (solo si hiciera falta)
La restauración se hace **siempre en una base de datos nueva**, nunca encima de la existente sin su autorización
expresa. Pídaselo a Claude: le indicará qué copia descargar (Actions → Copia de seguridad → la ejecución del día →
**Artifacts**) y le pedirá que escriba usted la clave cuando haga falta, sin que Claude la vea.

Pasos técnicos (para Claude o un técnico):
```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in auditagobierno-staging-AAAA-MM-DD.sql.gz.enc -pass env:BACKUP_PASSPHRASE | gunzip -c > copia.sql
node packages/db/scripts/verify-backup.mjs copia.sql     # comprueba que es restaurable
npx wrangler d1 create auditagobierno-restaurada          # base NUEVA (con autorización)
npx wrangler d1 execute auditagobierno-restaurada --remote --file copia.sql
```
Además existe la vuelta atrás de Cloudflare (D1 Time Travel) para los últimos días.
