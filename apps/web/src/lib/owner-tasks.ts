import { formatPeriod } from './format.ts';
import { deadlineState, todayMadrid, type Plazo } from './legislature.ts';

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
  {
    id: 'decisiones-publicacion',
    title: 'Decidir lo necesario para abrir la web al público',
    everyDays: null,
    doneOnce: true,
    why: 'Sin estas decisiones la web solo existe en la versión de pruebas, protegida con contraseña.',
    steps: () => [
      'Lea la guía 08 del proyecto (docs/guias/08-abrir-la-web-al-publico.md) o pídale a Claude que se la resuma.',
      'Elija y compre el dominio (gasto anual: autorícelo en el chat y dígale a Claude cuál es).',
      'Escriba a Claude el nombre del titular y el correo de contacto público.',
      'Encargue la revisión legal del aviso legal y la política de privacidad.',
      'Decida si se abre con las fichas pendientes de revisión (llevan el aviso) o si las revisa antes.',
      'Pulse «Hecho» cuando lo haya comunicado todo a Claude.',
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
    id: 'visados-columnas',
    title: 'Confirmar los títulos de las columnas de la tabla de visados de obra',
    everyDays: null,
    doneOnce: true,
    why: 'Los títulos de las columnas están en una imagen dentro del archivo del Ministerio y Claude no puede leerlos; sin su confirmación no se publica la estadística de construcción.',
    steps: () => [
      'Abra el Explorador de archivos y entre en Escritorio › AuditaGobierno › data › raw › mivau-visados.',
      'Haga doble clic en 09010600.xls: se abre en Excel (si aparece «Vista protegida», puede dejarlo así).',
      'Mire los títulos que hay encima de las columnas D a J (o haga una captura con la tecla Windows + Mayúsculas + S).',
      'Escriba a Claude esos títulos o pegue la captura en el chat.',
      'Pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'interior-llegadas',
    title: 'Descargar el informe quincenal de llegadas irregulares (Ministerio del Interior)',
    everyDays: 15,
    why: 'La web del Ministerio del Interior no deja descargar a los programas automáticos: sin su descarga, el dato no se actualiza.',
    steps: () => [
      'La PRIMERA vez descargue además el último informe de cada año de 2021 a 2025 (el que llega al 31 de diciembre), para tener la serie completa (guía 06 del proyecto).',
      'Abra www.interior.gob.es con su navegador y busque el «Informe quincenal de inmigración irregular» más reciente (si no lo encuentra, busque en Google «informe quincenal inmigración irregular interior.gob.es» y abra solo resultados de interior.gob.es).',
      'Descárguelo sin cambiarle el nombre.',
      'Muévalo a la carpeta Escritorio › AuditaGobierno › data › raw › interior.',
      'Escriba a Claude: «Hay un informe nuevo de Interior». Claude leerá las cifras, las comprobará y le enseñará la tabla antes de publicar.',
      'Pulse «Hecho» aquí.',
    ],
  },
  {
    id: 'barometro-cis',
    title: 'Pedir a Claude el barómetro del CIS del mes',
    everyDays: 30,
    why: 'La portada ordena los temas por lo que más preocupa según el último barómetro del CIS; hay uno nuevo cada mes.',
    steps: () => [
      'Cuando el CIS publique el barómetro del mes (suele ser a mediados de mes, en www.cis.es), escriba a Claude: «Añade el barómetro del CIS de <mes>».',
      'Claude preparará los datos con su fuente y le pedirá aprobarlos en el chat; hasta entonces la portada sigue con el anterior.',
      'Pulse «Hecho» aquí.',
    ],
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
  const [r, a, d, i, w, ins, pl, pe] = await db.batch([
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
    pendingReview: n(r), pendingAlerts: n(a), doubtfulCandidates: n(d), hasInauguration: n(i) > 0, dataProblems,
    waitingListLatest: ((w as { results?: { p: string | null }[] })?.results?.[0]?.p ?? null),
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
