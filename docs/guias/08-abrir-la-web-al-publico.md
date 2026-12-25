# Guía 08 · Abrir la web al público (Fase 18)

Hoy la web solo existe en la versión de pruebas, protegida con contraseña (Cloudflare Access). Para abrirla a todo el
mundo hacen falta unas **decisiones suyas** y después unos pasos técnicos que hace Claude con su autorización.
Claude puede comprobar en cualquier momento qué falta con `npm run preflight-production -w @ag/web`
(solo comprueba, no cambia nada).

## A. Lo que tiene que decidir o aportar usted
1. **El dominio** (la dirección de la web, por ejemplo `algo.es`). Es un **gasto anual** que requiere su autorización.
   - Puede comprarlo en Cloudflare (Panel › **Domain Registration** › **Register Domains**), que cobra el precio de
     coste del registro; el precio exacto aparece en esa pantalla antes de pagar.
   - Elija un nombre neutral, sin referencias a partidos (regla 13). Dígale a Claude cuál ha comprado.
2. **El titular** de la web: nombre y apellidos (decisión M-010: persona física, con opción futura de asociación).
3. **Un correo de contacto público** para la web (puede ser uno nuevo creado solo para ella).
4. **La revisión legal** del aviso legal y de la política de privacidad (borradores en la web de pruebas, `/aviso-legal`
   y `/privacidad`). Recomendable con un profesional (docs/08-legal.md).
5. **Las 328 fichas pendientes de revisión**: decidir si se abre la web con ellas (llevan el aviso «pendiente de
   revisión», que es transparente) o si prefiere revisarlas antes.

## B. Lo que hará Claude, con su autorización, cuando tenga lo anterior
1. Poner el dominio en la configuración y conectarlo a la web de producción.
2. Rellenar los datos del titular y del correo y quitar la marca de borrador de los textos legales.
3. Aplicar las 16 migraciones pendientes a la base de datos de producción (hoy vacía).
4. Cargar en producción las promesas, metodologías, estadísticas e hitos; registrar de nuevo las aprobaciones **a su
   nombre** (usted las autoriza en el chat).
5. Desplegar la web de producción y comprobarla página por página.
6. Con el dominio funcionando (paso D de `docs/18-agentes.md`): actualizar la página de privacidad, activar la medición de
   visitas sin cookies, preparar un resumen semanal de visitas y búsquedas y programar el repaso semanal del director.

## C. Lo que tendrá que hacer usted en Cloudflare (con instrucciones paso a paso en ese momento)
1. **Proteger el panel** del dominio nuevo con Cloudflare Access, solo la ruta `/admin` (como en la guía 03).
2. **Añadir el dominio nuevo a Turnstile** (la protección antispam del buzón, guía 05) y guardar la clave secreta en el
   Worker de producción.

## D. Qué cambia al abrirla
- La web deja de mostrar «Versión de desarrollo» y los buscadores pueden encontrarla (el panel sigue oculto).
- Se publica un mapa del sitio (`/sitemap.xml`) con todas las promesas y estadísticas.
- La versión de pruebas sigue existiendo, protegida, para probar los cambios antes de publicarlos.
