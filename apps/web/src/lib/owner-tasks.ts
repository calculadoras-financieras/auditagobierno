import { formatPeriod } from './format.ts';
import { deadlineState, todayMadrid, type Plazo } from './legislature.ts';
import { allBarometers, isApproved } from './portada.ts';

// Tareas periódicas del propietario (petición del 02-12-2026): todo lo que necesita su participación de forma regular
// aparece en el panel (Tareas) con instrucciones paso a paso, cuándo toca y un botón «Hecho» que queda registrado
// (tabla owner_task_log, solo inserción). Algunas tareas solo aparecen mientras hay algo pendiente y otras se cierran
// solas cuando ocurre lo que esperan (p. ej., la toma de posesión anotada).

export interface TaskContext {
  /** Fichas publicadas por delegación que aún no ha revisado una persona. */
  pendingReview: number;
  /** Alertas del BOE pendientes de revisar. */
  pendingAlerts: number;
  /** Frases candidatas marcadas como dudosas y aún pendientes. */
  doubtfulCandidates: number;
  /** ¿Está anotada la toma de posesión del Gobierno (hito ocurrido)? */
  hasInauguration: boolean;
  /** Indicadores con error o posible retraso (registro de datos). */
  dataProblems: number;
  /** Último dato publicado de las listas de espera (periodo), para que el propietario sepa qué buscar. */
  waitingListLatest: string | null;
  /** Propuestas de evaluación pendientes de revisión humana. */
  pendingEvaluations: number;
  /** Promesas con un plazo propio ya vencido que aún no tienen un estado final (M-031: un plazo vencido no cambia el estado solo). */
  expiredDeadlines: string[];
  /** Noticias encontradas que esperan a que una persona las publique o descarte. */
  pendingNews?: number;
  /** Barómetro del CIS que toca buscar: el mes siguiente al último aprobado y desde qué día (el 10 de ese mes). */
  cisNext?: { month: string; from: string } | null;
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** Mes de un barómetro a partir de su título («Barómetro de noviembre 2026» → «2026-11»). */
export function barometerMonth(title: string | null): string | null {
  const t = (title ?? '').toLowerCase();
  const i = MONTHS.findIndex((m) => t.includes(m));
  const y = /(20\d{2})/.exec(t)?.[1];
  return i >= 0 && y ? `${y}-${String(i + 1).padStart(2, '0')}` : null;
}
/** A partir del mes del último barómetro aprobado («2026-11»), el siguiente y el día desde el que conviene buscarlo. */
export function nextBarometer(latestMonth: string | null): { month: string; from: string } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(latestMonth ?? '');
  if (!m) return null;
  let y = Number(m[1]); let mo = Number(m[2]) + 1;
  if (mo === 13) { mo = 1; y++; }
  return { month: `${MONTHS[mo - 1]} de ${y}`, from: `${y}-${String(mo).padStart(2, '0')}-10` };
}

export interface OwnerTask {
  id: string;
  title: string;
  /** Cada cuántos días toca; null si es una tarea única. */
  everyDays: number | null;
  /** Tarea única que se cierra con «Hecho» (desaparece en cuanto consta una vez en el registro). */
  doneOnce?: boolean;
  why: string;
  steps: (ctx: TaskContext) => string[];
  link?: { href: string; label: string };
  /** Si devuelve false, la tarea no se muestra (no hay nada que hacer). */
  active?: (ctx: TaskContext) => boolean;
  /** Texto con la cantidad pendiente, si aplica. */
  count?: (ctx: TaskContext) => number;
  /** Solo aparece cuando estas otras tareas ya constan como hechas (p. ej., primero el dominio, después su protección). */
  after?: string[];
}

export const OWNER_TASKS: OwnerTask[] = [
  {
    id: 'toma-posesion',
    title: 'Anotar la toma de posesión del nuevo Gobierno',
    everyDays: null,
    why: 'Pone en marcha el reloj del Gobierno, los plazos de todas las promesas y la barra del millón de viviendas.',
    steps: () => [
      'Espere a que el BOE publique el real decreto de nombramiento del Presidente del Gobierno.',
      'En el panel, entre en «Legislatura».',
      'Elija «Toma de posesión del Gobierno», escriba la fecha y deje «Ocurrido».',
      'Pegue el enlace del BOE (empieza por https://www.boe.es/) y el título del documento, y pulse «Anotar hito».',
      'Esta tarea desaparece sola cuando el hito queda anotado.',
    ],
    link: { href: '/admin/legislatura', label: 'Ir a Legislatura' },
    active: (c) => !c.hasInauguration,
  },
  // ── Seguridad de las cuentas (auditoría de seguridad del 02-12-2026) ──────────────────────────────────────────────
  {
    id: 'seguridad-2fa-github',
    title: 'Activar la verificación en dos pasos en GitHub',
    everyDays: null,
    doneOnce: true,
    why: 'Quien entre en su cuenta de GitHub podría cambiar el código de la web. Con la verificación en dos pasos, además de la contraseña hace falta un código de su móvil.',
    steps: () => [
      'Instale en su móvil una aplicación de códigos: «Microsoft Authenticator» o «Google Authenticator» (gratuitas, en la tienda de su móvil).',
      'En el ordenador, entre en https://github.com con la cuenta del proyecto.',
      'Pulse su foto (arriba a la derecha) › Settings › en el menú de la izquierda, «Password and authentication».',
      'En «Two-factor authentication», pulse «Enable two-factor authentication». Si ya pone «Enabled», ya lo tiene: pulse «Hecho» aquí.',
      'Elija «Authenticator app», abra la aplicación del móvil, pulse «+» o «Añadir cuenta» y escanee el código QR de la pantalla.',
      'Escriba en GitHub el código de 6 cifras que muestra el móvil y pulse «Continue».',
      'GitHub le enseña unos «recovery codes» (códigos de recuperación): pulse «Download» y guarde el archivo FUERA de la carpeta AuditaGobierno (por ejemplo, en un USB o impreso en papel). Sirven si pierde el móvil. No los envíe por el chat.',
      'Pulse «I have saved my recovery codes» y después «Hecho» aquí.',
    ],
  },
  {
    id: 'seguridad-2fa-cloudflare',
    title: 'Activar la verificación en dos pasos en Cloudflare',
    everyDays: null,
    doneOnce: true,
    why: 'Cloudflare guarda la web, la base de datos y sus claves. Es la cuenta más importante del proyecto.',
    steps: () => [
      'Entre en https://dash.cloudflare.com con su cuenta.',
      'Pulse el icono de su perfil (arriba a la derecha) › «My Profile» › pestaña «Authentication».',
      'En «Two-Factor Authentication», pulse «Set up» (o «Enable»). Si ya aparece activada, pulse «Hecho» aquí.',
      'Elija la aplicación del móvil (la misma de GitHub sirve), escanee el código QR y escriba el código de 6 cifras.',
      'Guarde los «backup codes» igual que los de GitHub: fuera de la carpeta del proyecto y nunca en el chat.',
      'Pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'seguridad-github',
    title: 'Activar los avisos de seguridad del repositorio de GitHub',
    everyDays: null,
    doneOnce: true,
    why: 'Permite que quien encuentre un fallo de seguridad le avise en privado, le avisa si alguna pieza de software que usa la web tiene un fallo conocido, e impide borrar por error el historial del código. No cambia nada de la web.',
    steps: () => [
      'Entre en https://github.com/calculadoras-financieras/auditagobierno y pulse la pestaña «Settings» (arriba, la del engranaje).',
      'En el menú de la izquierda pulse «Advanced Security» (en algunas cuentas se llama «Code security»).',
      'Pulse «Enable» en estas tres opciones: «Private vulnerability reporting», «Dependabot alerts» y «Dependabot security updates». (Dependabot puede proponer actualizaciones; no cambian la web hasta que Claude las revise y usted lo autorice.)',
      'Ahora, en el menú de la izquierda, pulse «Rules» › «Rulesets» › «New ruleset» › «New branch ruleset».',
      'Ruleset name: «proteger-main». Enforcement status: «Active».',
      'En «Target branches» pulse «Add target» › «Include default branch».',
      'En «Rules» deje marcadas SOLO «Restrict deletions» y «Block force pushes» (suelen venir marcadas). No marque «Require a pull request»: impediría a Claude subir los cambios como ahora.',
      'Pulse «Create» abajo del todo y después «Hecho» aquí.',
    ],
  },
  {
    id: 'recorrer-panel-pruebas',
    title: 'Recorrer el panel de la web de pruebas con su sesión',
    everyDays: null,
    doneOnce: true,
    why: 'Es lo único que falta de la fase de seguridad y pruebas: Claude ha recorrido el panel en su ordenador, pero no puede entrar con su sesión en la web de pruebas.',
    steps: () => [
      'Abra https://auditagobierno-staging.ag-web.workers.dev/admin e inicie sesión como siempre.',
      'Pulse una por una las secciones del menú del panel (Resumen, Tareas, Datos, Candidatos, Compromisos… hasta Configuración). No hace falta pulsar ningún botón de aprobar ni guardar.',
      'Si alguna pantalla da error, sale vacía cuando no debería o algo se ve raro, haga una captura (tecla Windows + Mayúsculas + S) y péguela en el chat con el nombre de la sección.',
      'Si todo se ve bien, escriba a Claude «Panel de pruebas revisado, sin problemas» y pulse «Hecho» aquí.',
    ],
    link: { href: '/admin', label: 'Ir al Resumen del panel' },
  },
  {
    id: 'revisar-comparaciones',
    title: 'Revisar los textos de comparación entre INE y Eurostat',
    everyDays: null,
    doneOnce: true,
    why: 'Algunas estadísticas se comparan con la misma medida de otro organismo (por ejemplo, el paro del INE y el de Eurostat). Los textos que explican por qué las cifras no coinciden los redactó Claude y conviene que usted los lea.',
    steps: () => [
      'En la web, entre en «Indicadores» y abra la inflación (IPC) y la tasa de paro (EPA) del INE. (Las fichas de Eurostat de inflación y paro muestran la misma comparación vista desde el otro lado.)',
      'En cada una, baje hasta el apartado «Comparación: …» y lea el texto que explica las diferencias entre los dos organismos.',
      'Si algo no se entiende o le parece que favorece una lectura política, cópielo en el chat y diga qué le chirría: Claude lo reescribirá y se lo enseñará.',
      'Cuando estén bien, pulse «Hecho» aquí.',
    ],
    link: { href: '/indicadores', label: 'Ir a Indicadores' },
  },
  {
    id: 'decidir-copias',
    title: 'Decidir dónde se guardan las copias de seguridad',
    everyDays: null,
    doneOnce: true,
    why: 'Hoy las copias diarias se guardan cifradas en GitHub. Como el repositorio es público, cualquiera con cuenta de GitHub puede descargarlas, aunque sin su clave no puede leerlas.',
    steps: () => [
      'Opción A, dejarlo como está: es seguro mientras su clave de copias (guía 04) sea larga y solo la tenga usted. No cuesta nada.',
      'Opción B, guardarlas en Cloudflare R2 (un almacén privado): nadie más podría descargarlas. El uso cabe en la parte gratuita, pero Cloudflare exige registrar una tarjeta para activarlo.',
      'Escriba a Claude «Copias: opción A» u «opción B». Con la B, Claude le dará los pasos para activar R2 y preparará el cambio para que usted lo autorice.',
      'Pulse «Hecho» aquí.',
    ],
  },
  // ── Abrir la web al público (guía 08). Cada paso es pequeño; los técnicos aparecen cuando toca. ─────────────────────
  {
    id: 'elegir-dominio',
    title: 'Elegir y comprar el dominio de la web',
    everyDays: null,
    doneOnce: true,
    why: 'Es la dirección pública de la web (por ejemplo, algo.es). Sin dominio no se puede abrir al público. Es un gasto anual.',
    steps: () => [
      'Piense un nombre neutral, sin referencias a partidos ni apariencia de organismo oficial (no use «gob», «ministerio» ni escudos).',
      'Entre en https://dash.cloudflare.com › menú izquierdo «Domain Registration» › «Register Domains».',
      'Escriba el nombre y mire si está libre y su precio anual (aparece antes de pagar). Si duda entre varios, pregunte a Claude.',
      'Escriba a Claude en el chat: «Autorizo comprar el dominio X por Y € al año». La compra la hace usted en esa misma pantalla con su tarjeta (Claude no puede introducir datos de pago).',
      'Cuando esté comprado, escriba a Claude: «Ya tengo el dominio X» y pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'datos-titular',
    title: 'Dar a Claude el nombre del titular y el correo de contacto público',
    everyDays: null,
    doneOnce: true,
    why: 'La ley (LSSI-CE) obliga a que el aviso legal identifique al titular de la web y un correo de contacto. Mientras falten, las páginas legales muestran «[pendiente]».',
    steps: () => [
      'Cree, si quiere, un correo nuevo solo para la web (por ejemplo en Gmail u Outlook): será PÚBLICO y recibirá peticiones de rectificación y de protección de datos.',
      'Escriba a Claude en el chat: «Titular: nombre y apellidos. Correo público: …». Si el profesional que revise los textos le dice que debe figurar su NIF, añádalo también.',
      'Claude lo pondrá en el aviso legal y en la política de privacidad y se lo enseñará antes de publicarlo.',
      'Pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'licencia-codigo',
    title: 'Decidir la licencia del código de la web',
    everyDays: null,
    doneOnce: true,
    why: 'El código está a la vista en GitHub, pero sin licencia nadie puede reutilizarlo legalmente. Los datos ya tienen la suya (CC BY 4.0, decisión M-009).',
    steps: () => [
      'Opciones habituales: «MIT» (cualquiera puede reutilizarlo, también con fines comerciales, citando la autoría); «AGPL-3.0» (quien lo use en otra web debe publicar también sus cambios); o «sin licencia» (todos los derechos reservados; entonces la web no dirá «código abierto»).',
      'Si tiene dudas, pida a Claude que le explique las diferencias o consúltelo en la revisión legal.',
      'Escriba a Claude: «Licencia del código: …». Claude añadirá el archivo LICENSE y ajustará el aviso legal.',
      'Pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'revision-legal',
    title: 'Leer y aprobar los textos legales de la web',
    everyDays: null,
    doneOnce: true,
    why: 'Decidió no pagar a un abogado (03-12-2026). Claude ha hecho una revisión conservadora del aviso legal y la privacidad (docs/08-legal.md § 6). Claude no es abogado: reduce los riesgos, pero no los elimina. Falta que usted, como titular, lea los textos y los apruebe.',
    steps: () => [
      'Abra en la web de pruebas las páginas /aviso-legal y /privacidad (enlaces «Aviso legal» y «Privacidad» al pie de cualquier página).',
      'Léalas con calma. Fíjese sobre todo en lo que le compromete a usted: responder a las peticiones de rectificación en un máximo de siete días, y que su nombre y su correo aparecen publicados.',
      'Si quiere cambiar algo, escríbalo a Claude en el chat. Si está de acuerdo, escriba: «Apruebo los textos legales». Claude quitará la marca de borrador.',
      'Si algún día recibe una reclamación formal o una amenaza de demanda, no responda sin consultar antes a un profesional (los colegios de abogados tienen orientación gratuita).',
      'Pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'decidir-fichas-apertura',
    title: 'Decidir si se abre la web con fichas «pendientes de revisión»',
    everyDays: null,
    doneOnce: true,
    why: 'Muchas fichas se publicaron por delegación (M-028) con el aviso «pendiente de revisión». Es transparente, pero usted decide si abrir con ellas o revisarlas antes.',
    steps: () => [
      'Mire en el panel (Compromisos › «Publicadas pendientes de tu revisión») cuántas quedan.',
      'Escriba a Claude una de estas dos frases: «Abrimos con las fichas pendientes y su aviso» o «Quiero revisarlas antes de abrir».',
      'Pulse «Hecho» aquí.',
    ],
    link: { href: '/admin/compromisos', label: 'Ir a Compromisos' },
  },
  {
    id: 'access-produccion',
    title: 'Proteger el panel del dominio nuevo con Cloudflare Access',
    everyDays: null,
    doneOnce: true,
    after: ['autorizar-apertura'],
    why: 'En la web pública el panel (/admin) debe pedir identificación, igual que en la de pruebas. Sin esto la web bloquea el panel de producción y usted no podría usarlo.',
    steps: () => [
      'Espere a que Claude le diga que el dominio ya está conectado a la web.',
      'Entre en https://one.dash.cloudflare.com (Zero Trust) › menú izquierdo «Access» › «Applications» › «Add an application» › «Self-hosted».',
      'Application name: «AuditaGobierno panel». En «Application domain» escriba su dominio y, en «Path», escriba: admin',
      'Pulse «Next». En la política: Policy name «Solo propietario», Action «Allow»; en «Include» elija «Emails» y escriba su correo (el mismo con el que entra en el panel de pruebas).',
      'Pulse «Next» y «Add application» (o «Save»). No cambie nada más.',
      'Escriba a Claude: «Access de producción hecho». Claude leerá los dos datos técnicos que necesita la web (no son secretos) y comprobará que /admin pide identificación.',
      'Pulse «Hecho» aquí. (Si las pantallas no coinciden, pida a Claude las instrucciones actualizadas; la guía 03 explica lo mismo para la web de pruebas.)',
    ],
  },
  {
    id: 'turnstile-produccion',
    title: 'Activar la protección antispam del buzón en el dominio nuevo',
    everyDays: null,
    doneOnce: true,
    after: ['autorizar-apertura'],
    why: 'El buzón solo funciona con la protección Turnstile; hay que autorizar el dominio nuevo y guardar la clave secreta en la web de producción.',
    steps: () => [
      'Entre en https://dash.cloudflare.com › menú izquierdo «Turnstile» › pulse el widget «AuditaGobierno buzón» › «Settings» (o «Edit»).',
      'En «Hostname management» pulse «Add hostnames», escriba su dominio (sin https://) y pulse «Add» y «Save».',
      'Copie la «Secret Key» (botón «Copy»). NO la pegue en el chat.',
      'Vaya a «Workers & Pages» › pulse «auditagobierno» (la de producción, sin «staging») › «Settings» › «Variables and Secrets» › «Add».',
      'Type: «Secret». Variable name: TURNSTILE_SECRET (exactamente así). Value: pegue la clave. Pulse «Deploy» (o «Save»).',
      'Escriba a Claude: «Turnstile de producción hecho» y pulse «Hecho» aquí. (Guía 05.)',
    ],
  },
  {
    id: 'autorizar-apertura',
    title: 'Autorizar la apertura de la web al público',
    everyDays: null,
    doneOnce: true,
    after: ['elegir-dominio', 'datos-titular', 'licencia-codigo', 'revision-legal', 'decidir-fichas-apertura'],
    why: 'Es el último paso: la web deja de ser de pruebas, los buscadores pueden encontrarla y cualquiera puede leerla.',
    steps: () => [
      'Escriba a Claude: «Autorizo abrir la web al público».',
      'Claude comprobará que todo está listo (sin cambiar nada), le enseñará la lista y, con su permiso, preparará la base de datos de producción y publicará la web (guía 08, apartado B).',
      'Pulse «Hecho» aquí en cuanto haya escrito la autorización: aparecerán las dos tareas de Cloudflare que tiene que hacer usted (proteger el panel y activar el antispam del buzón) cuando Claude le avise de que el dominio está conectado.',
    ],
  },
  {
    id: 'limite-peticiones',
    title: 'Poner un límite de peticiones contra abusos (Cloudflare)',
    everyDays: null,
    doneOnce: true,
    after: ['autorizar-apertura'],
    why: 'Evita que un programa abuse del buzón o de las descargas de datos haciendo miles de peticiones seguidas. El plan gratuito de Cloudflare incluye una regla; no tiene coste.',
    steps: () => [
      'Entre en https://dash.cloudflare.com y pulse su dominio.',
      'Menú izquierdo: «Security» › «Security rules» (o «WAF») › «Rate limiting rules» › «Create rule».',
      'Rule name: «Límite buzón y datos».',
      'En «If incoming requests match…»: Field «URI Path», Operator «starts with», Value: /buzon/enviar. Pulse «Or» y añada otra línea: Field «URI Path», Operator «starts with», Value: /datos/',
      'En «With the same characteristics» deje «IP». Cuando se superen 20 peticiones en 10 segundos, acción «Block» durante 10 segundos.',
      'Pulse «Deploy». Escriba a Claude «Límite de peticiones hecho»: comprobará que la web sigue funcionando con normalidad.',
      'Pulse «Hecho» aquí. (Si las opciones de la pantalla no coinciden, pida a Claude las instrucciones actualizadas.)',
    ],
  },
  {
    id: 'renovar-dominio',
    title: 'Comprobar la renovación automática del dominio',
    everyDays: 365,
    after: ['elegir-dominio'],
    why: 'Si el dominio caduca, la web deja de funcionar y otra persona podría comprarlo.',
    steps: () => [
      'Entre en https://dash.cloudflare.com › «Domain Registration» › «Manage Domains».',
      'Compruebe que su dominio tiene «Auto-renew» activado y que la tarjeta guardada sigue vigente.',
      'Pulse «Hecho» aquí (volverá dentro de un año).',
    ],
  },
  {
    id: 'avisos-github',
    title: 'Activar el correo de aviso de GitHub cuando falle una tarea automática',
    everyDays: null,
    doneOnce: true,
    why: 'Así se entera por correo si la actualización de datos, la vigilancia o la copia de seguridad fallan, sin tener que entrar en el panel.',
    steps: () => [
      'Entre en https://github.com con la cuenta del proyecto.',
      'Pulse su foto (arriba a la derecha) › Settings › Notifications.',
      'En el apartado «System», busque «Actions»: marque Email y «Only notify for failed workflows».',
      'Si llega un correo de fallo, escriba a Claude «Ha fallado la tarea X de GitHub». (Guía 07 del proyecto.)',
      'Pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'interior-llegadas',
    title: 'Descargar el informe de llegadas irregulares de fin de mes (Ministerio del Interior)',
    everyDays: 30,
    why: 'La web del Ministerio del Interior no deja descargar a los programas automáticos: sin su descarga, el dato no se actualiza. Solo hace falta el informe que termina el último día de cada mes (sale en los primeros días del mes siguiente).',
    steps: () => [
      'Abra www.interior.gob.es con su navegador y busque el «Informe quincenal de inmigración irregular» más reciente (si no lo encuentra, busque en Google «informe quincenal inmigración irregular interior.gob.es» y abra solo resultados de interior.gob.es).',
      'Compruebe que el nombre del archivo termina en el último día de un mes (por ejemplo, «…al_31-12-2026.pdf» o «…al_31-01-2027.pdf»). Si el más reciente acaba el día 15, espere al siguiente.',
      'Descárguelo sin cambiarle el nombre y muévalo a la carpeta Escritorio › AuditaGobierno › data › raw › interior.',
      'Escriba a Claude: «Hay un informe nuevo de Interior». Claude leerá las cifras, comprobará que cuadran y le enseñará la tabla antes de publicar.',
      'Pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'barometro-cis',
    title: 'Avisar a Claude cuando salga el barómetro del CIS del mes',
    everyDays: null,
    why: 'La portada ordena los temas por lo que más preocupa según el último barómetro del CIS. Sale uno cada mes, sin fecha fija (el avance suele publicarse entre los días 10 y 25). Esta tarea aparece sola el día 10 y desaparece sola cuando se añade el barómetro nuevo.',
    steps: (c) => [
      'Abra https://www.cis.es/es/avance-de-resultados',
      `Busque «Barómetro de ${c.cisNext?.month ?? 'este mes'}». Puede que antes aparezca un aviso «Próxima entrega del avance de resultados…» con el día y la hora: entonces espere a ese día.`,
      'Si ya está publicado, escriba a Claude: «Hay un barómetro nuevo del CIS». Claude lo descargará, comprobará las cifras con los dos documentos del CIS y le pedirá aprobarlo antes de que salga en la portada.',
      'Si todavía no está, no haga nada: vuelva a mirarlo dentro de unos días. No hace falta pulsar «Hecho».',
    ],
    active: (c) => !!c.cisNext && todayMadrid() >= c.cisNext.from,
  },
  {
    id: 'sanidad-listas-espera',
    title: 'Comprobar si hay un informe nuevo de listas de espera (Ministerio de Sanidad)',
    everyDays: 30,
    why: 'El Ministerio publica el informe dos veces al año, solo en PDF y sin fecha fija.',
    steps: (c) => [
      'Abra https://www.sanidad.gob.es/estadEstudios/estadisticas/inforRecopilaciones/listaEspera.htm',
      `Mire la fecha de «Últimos datos disponibles». El último dato que tiene la web es del ${c.waitingListLatest ? formatPeriod(c.waitingListLatest) : 'ninguno'}.`,
      'Si la fecha es más reciente, escriba a Claude: «Hay un informe nuevo de listas de espera». Claude lo descargará, comprobará las cifras y le pedirá aprobarlas.',
      'Si no hay informe nuevo, pulse «Hecho» igualmente: la tarea volverá dentro de un mes.',
    ],
  },
  {
    id: 'revisar-fichas',
    title: 'Revisar las fichas publicadas pendientes de su revisión',
    everyDays: 7,
    why: 'Las fichas publicadas por delegación (M-028) muestran «pendiente de revisión» hasta que usted las revisa.',
    steps: () => [
      'En el panel, entre en «Compromisos».',
      'En «Publicadas pendientes de tu revisión», lea cada ficha (puede hacerlo por áreas, poco a poco).',
      'Si está bien, márquela como revisada; si ve un error, use el formulario de corrección de la ficha.',
    ],
    link: { href: '/admin/compromisos', label: 'Ir a Compromisos' },
    active: (c) => c.pendingReview > 0,
    count: (c) => c.pendingReview,
  },
  {
    id: 'frases-dudosas',
    title: 'Decidir las frases dudosas del buscador de promesas',
    everyDays: 7,
    why: 'Son frases de los programas que pueden ser o no una promesa: necesitan su criterio.',
    steps: () => [
      'En el panel, entre en «Candidatos» y abra la pestaña de dudosas.',
      'Para cada frase, escriba su criterio en «Mi criterio» (por ejemplo: «es una promesa concreta» o «es solo una intención»).',
    ],
    link: { href: '/admin/candidatos', label: 'Ir a Candidatos' },
    active: (c) => c.doubtfulCandidates > 0,
    count: (c) => c.doubtfulCandidates,
  },
  {
    id: 'noticias-por-publicar',
    title: 'Publicar o descartar las noticias del día',
    everyDays: 1,
    why: 'La búsqueda diaria deja aquí las noticias que encuentra. Ninguna sale en la portada hasta que usted la publica.',
    steps: () => [
      'Pulse el botón de abajo para abrir las noticias por publicar.',
      'En cada una, pulse «Abrir la noticia» y compruebe que el titular dice lo mismo que el medio, sin opiniones.',
      'Si hace falta, retoque el titular en la casilla (corto y neutral). Después pulse «Publicar». Si no interesa, pulse «Descartar».',
    ],
    link: { href: '/admin/noticias', label: 'Abrir las noticias' },
    active: (c) => (c.pendingNews ?? 0) > 0,
    count: (c) => c.pendingNews ?? 0,
  },
  {
    id: 'alertas-boe',
    title: 'Revisar las alertas del BOE y del Consejo de Ministros',
    everyDays: 7,
    why: 'La vigilancia diaria del BOE y de las referencias del Consejo de Ministros detecta normas y proyectos que pueden afectar a una promesa; una persona decide si es así.',
    steps: () => [
      'En el panel, entre en «Alertas».',
      'Abra cada alerta y decida si afecta a alguna promesa. Si afecta, escriba cuál en la nota y pulse «Marcar como revisada»; Claude preparará la propuesta de evaluación. Si no, escriba el motivo y descártela.',
    ],
    link: { href: '/admin/alertas', label: 'Ir a Alertas' },
    active: (c) => c.pendingAlerts > 0,
    count: (c) => c.pendingAlerts,
  },
  {
    id: 'evaluaciones-pendientes',
    title: 'Revisar las propuestas de evaluación',
    everyDays: 7,
    why: 'Ninguna promesa cambia de estado en la web hasta que usted aprueba su evaluación.',
    steps: () => [
      'En el panel, entre en «Evaluaciones».',
      'En cada propuesta, compare la explicación y las pruebas con el criterio de la metodología que aparece debajo.',
      'Si encaja, pulse «Aprobar». Si no, escriba el motivo y pulse «Rechazar» (Claude preparará otra propuesta si hace falta).',
    ],
    link: { href: '/admin/evaluaciones', label: 'Ir a Evaluaciones' },
    active: (c) => c.pendingEvaluations > 0,
    count: (c) => c.pendingEvaluations,
  },
  {
    id: 'plazos-vencidos',
    title: 'Revisar las promesas cuyo plazo ha vencido',
    everyDays: 7,
    why: 'Un plazo vencido no cambia el estado de la promesa automáticamente (M-031): una persona debe revisarlo con las fuentes oficiales.',
    steps: (c) => [
      `Promesas con el plazo vencido: ${c.expiredDeadlines.join(', ')}.`,
      'Abra cada una en la web (Compromisos › buscar el código) y mire si consta en el BOE o en otra fuente oficial que se haya cumplido.',
      'Escriba a Claude: «Revisa las promesas con plazo vencido». Claude preparará la evaluación con sus fuentes para que usted la apruebe.',
    ],
    link: { href: '/compromisos', label: 'Ir a Compromisos' },
    active: (c) => c.expiredDeadlines.length > 0,
    count: (c) => c.expiredDeadlines.length,
  },
  {
    id: 'datos-con-aviso',
    title: 'Avisar a Claude de las estadísticas con retraso o error',
    everyDays: 7,
    why: 'El registro de datos ha detectado estadísticas que no se están actualizando como deberían.',
    steps: () => [
      'En el panel, entre en «Datos» y mire las filas marcadas en rojo o naranja.',
      'Escriba a Claude: «Revisa las estadísticas con aviso en el panel de Datos».',
    ],
    link: { href: '/admin/datos', label: 'Ir a Datos' },
    active: (c) => c.dataProblems > 0,
    count: (c) => c.dataProblems,
  },
];

export const TASK_IDS = new Set(OWNER_TASKS.map((t) => t.id));

export type TaskStatus = 'atrasada' | 'hoy' | 'proxima' | 'cuando_ocurra';
export interface TaskView {
  task: OwnerTask;
  lastDone: string | null;
  due: string | null; // AAAA-MM-DD
  status: TaskStatus;
  daysToDue: number | null;
  count: number | null;
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const DAY = 86_400_000;

/** Calcula qué tareas tocan y cuándo. Las tareas nunca hechas tocan hoy. Orden: atrasadas, hoy, próximas, únicas. */
export function planTasks(ctx: TaskContext, lastDone: Map<string, string>, now: Date, tasks: OwnerTask[] = OWNER_TASKS): TaskView[] {
  const today = ymd(now);
  const out: TaskView[] = [];
  for (const task of tasks) {
    if (task.active && !task.active(ctx)) continue;
    const last = lastDone.get(task.id) ?? null;
    if (task.doneOnce && last) continue;
    if (task.after?.some((id) => !lastDone.has(id))) continue;
    let due: string | null = null;
    let status: TaskStatus = 'cuando_ocurra';
    let daysToDue: number | null = null;
    if (task.everyDays !== null) {
      due = last ? ymd(new Date(Date.parse(last) + task.everyDays * DAY)) : today;
      daysToDue = Math.round((Date.parse(due) - Date.parse(today)) / DAY);
      status = daysToDue < 0 ? 'atrasada' : daysToDue === 0 ? 'hoy' : 'proxima';
    }
    out.push({ task, lastDone: last, due, status, daysToDue, count: task.count ? task.count(ctx) : null });
  }
  const order: TaskStatus[] = ['atrasada', 'hoy', 'cuando_ocurra', 'proxima'];
  return out.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || (a.daysToDue ?? 0) - (b.daysToDue ?? 0));
}

/** Tareas que requieren atención ahora (atrasadas, de hoy o únicas pendientes). */
export const needsAttention = (v: TaskView[]) => v.filter((t) => t.status !== 'proxima').length;

export async function loadTaskContext(db: D1Database, dataProblems: number): Promise<TaskContext> {
  const [r, a, d, i, w, ins, pl, pe, nw] = await db.batch([
    db.prepare('SELECT COUNT(*) AS n FROM v_pending_review'),
    db.prepare(`SELECT (SELECT COUNT(*) FROM boe_alerts WHERE status = 'pendiente') + (SELECT COUNT(*) FROM cm_alerts WHERE status = 'pendiente') AS n`),
    db.prepare(`SELECT COUNT(*) AS n FROM candidates WHERE status = 'pendiente' AND triage = 'dudosa'`),
    db.prepare(`SELECT COUNT(*) AS n FROM v_public_legislature_events e WHERE e.kind = 'toma_posesion' AND e.status = 'ocurrido'
                  AND e.legislature_id = (SELECT value FROM settings WHERE key = 'legislatura_referencia')`),
    db.prepare(`SELECT MAX(period_end) AS p FROM v_observations_current WHERE indicator_id = 'sanidad-lista-espera-quirurgica'`),
    db.prepare(`SELECT e.event_date AS d FROM v_public_legislature_events e WHERE e.kind = 'toma_posesion' AND e.status = 'ocurrido'
                  AND e.legislature_id = (SELECT value FROM settings WHERE key = 'legislatura_referencia')`),
    db.prepare(`SELECT c.public_code, c.evaluation_status, m.formula_json FROM v_public_methodologies m JOIN commitments c ON c.id = m.commitment_id
                 WHERE m.formula_json LIKE '%"plazos"%' AND c.evaluation_status NOT IN ('cumplido', 'incumplido', 'suspendido_retirado')`),
    db.prepare('SELECT COUNT(*) AS n FROM v_pending_evaluations'),
    db.prepare(`SELECT COUNT(*) AS n FROM news_items WHERE status = 'pendiente'`),
  ]);
  const n = (x: unknown) => ((x as { results?: { n: number }[] })?.results?.[0]?.n ?? 0);
  const inauguration = ((ins as { results?: { d: string }[] })?.results?.[0]?.d ?? null);
  const today = todayMadrid();
  const expiredDeadlines = ((pl as { results?: { public_code: string; formula_json: string }[] })?.results ?? [])
    .filter((row) => {
      try {
        const plazos = (JSON.parse(row.formula_json) as { plazos?: Plazo[] }).plazos ?? [];
        return plazos.some((p) => deadlineState(p, inauguration, today).expired);
      } catch { return false; }
    })
    .map((row) => row.public_code)
    .sort();
  return {
    expiredDeadlines,
    pendingEvaluations: n(pe),
    pendingNews: n(nw),
    pendingReview: n(r), pendingAlerts: n(a), doubtfulCandidates: n(d), hasInauguration: n(i) > 0, dataProblems,
    waitingListLatest: ((w as { results?: { p: string | null }[] })?.results?.[0]?.p ?? null),
    cisNext: nextBarometer(barometerMonth(allBarometers().find(isApproved)?.titulo ?? null)),
  };
}

export async function loadLastDone(db: D1Database): Promise<Map<string, string>> {
  const { results } = await db.prepare('SELECT task_id, MAX(done_at) AS t FROM owner_task_log GROUP BY task_id').all<{ task_id: string; t: string }>();
  return new Map(results.map((r) => [r.task_id, r.t]));
}

export async function loadTaskHistory(db: D1Database, limit = 30) {
  const { results } = await db
    .prepare('SELECT l.task_id, l.done_at, l.note, u.name AS user_name FROM owner_task_log l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.done_at DESC LIMIT ?')
    .bind(limit)
    .all<{ task_id: string; done_at: string; note: string | null; user_name: string | null }>();
  return results;
}
