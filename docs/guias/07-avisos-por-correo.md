# Guía 07 · Recibir un correo cuando falle una tarea automática

Las tareas automáticas de Revisando Promesas (actualización diaria de datos, vigilancia del BOE y del Consejo de Ministros,
copia de seguridad y comprobaciones mensuales) se ejecutan en GitHub. Si una falla, GitHub puede enviarle un **correo**.
Es gratuito. Unos 3 minutos, una sola vez.

## A. Activar el aviso
1. Entre en **https://github.com** con la cuenta del proyecto.
2. Arriba a la derecha, pulse su **foto o icono** y elija **Settings** (Configuración).
3. En el menú de la izquierda, pulse **Notifications** (Notificaciones).
4. Baje hasta el apartado **System** y busque **Actions**. Si no lo ve, use la búsqueda del navegador (Ctrl+F) y escriba `Actions`.
5. En **Actions**, marque que le avise por **Email** y elija **Only notify for failed workflows** (avisar solo cuando algo falle).
6. Los cambios se guardan solos.

## B. Qué hacer si llega un correo de fallo
- El correo dice qué tarea ha fallado (por ejemplo, «Datos diarios»).
- No hace falta que haga nada técnico: escriba a Claude **«Ha fallado la tarea X de GitHub»**.
- Un fallo aislado suele deberse a que una web oficial no respondió ese día; la tarea lo vuelve a intentar al día siguiente.

## C. Otros avisos que ya existen
- En el panel › **Datos** aparece un aviso en rojo si la actualización automática lleva más de 36 horas sin consultar
  datos, y una marca en cada estadística con retraso o error.
- En el panel › **Tareas** aparece «Avisar a Claude de las estadísticas con retraso o error» cuando hace falta.
