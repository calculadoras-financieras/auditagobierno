# Guía 06 · Descargar los informes de llegadas irregulares (Ministerio del Interior)

La web del Ministerio del Interior no permite que Claude ni ningún programa automático descargue sus informes. Por eso el
**propietario los descarga a mano** con su navegador y un programa de AuditaGobierno lee después las cifras, que se
comprueban y se aprueban antes de publicarse. Unos 5 minutos la primera vez; después, 1 minuto cada quince días.

## A. Dónde están los informes
1. Abra su navegador (Chrome, Edge…) y entre en **https://www.interior.gob.es**.
2. Busque la sección de prensa con los **balances e informes** del Ministerio. Si no la encuentra en los menús, escriba en
   Google: `informe quincenal inmigración irregular interior.gob.es` y abra el resultado que esté en **interior.gob.es**
   (no use copias de otras webs).
3. Verá una lista de informes por años. El que nos interesa se llama **«Informe quincenal de inmigración irregular»** (o un
   nombre parecido) y cuenta las llegadas desde el 1 de enero hasta una fecha.

## B. Qué descargar la primera vez
Descargue estos PDF (pulse sobre cada uno; si se abre en el navegador, pulse el icono de descarga ⬇):
1. **El más reciente** de 2026.
2. **El último de cada año** de 2021 a 2025: el que llega hasta el **31 de diciembre** (son 5 archivos).

No cambie el nombre de los archivos.

## C. Dónde guardarlos
1. Abra el **Explorador de archivos** de Windows.
2. Vaya a `Escritorio` → `AuditaGobierno` → `data` → `raw` → `interior`.
3. Mueva ahí los PDF descargados (desde la carpeta **Descargas**: selecciónelos, pulse **Ctrl+X**, entre en la carpeta
   `interior` y pulse **Ctrl+V**).

Esta carpeta **no se sube a GitHub**: los PDF se quedan solo en su ordenador.

## D. Avisar a Claude
Escriba en el chat: **«Ya están los informes de Interior»**. Claude leerá las cifras con un programa, comprobará que cuadran
y le enseñará la tabla antes de publicar nada.

## Después: una vez al mes
Solo hace falta el informe que termina el **último día de un mes** (el nombre del archivo acaba, por ejemplo, en
`…al_31-12-2026.pdf`); sale en los primeros días del mes siguiente. Descárguelo, guárdelo en la misma carpeta y escriba a
Claude «Hay un informe nuevo de Interior». No hace falta borrar los anteriores. La tarea del panel le avisa cada mes.

**Si algo falla:** si la web le muestra un error, pruebe más tarde o desde otro navegador. Si no encuentra el informe, envíe
a Claude el enlace de la página donde esté buscando (solo el enlace; Claude no puede abrirla, pero le dirá qué buscar).
