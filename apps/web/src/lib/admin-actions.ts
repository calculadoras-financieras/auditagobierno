// Acciones del panel. Cada acción comprueba permisos, valida la entrada y se ejecuta como UNA transacción
// (D1 batch) que incluye su registro en `audit_log`. Las reglas de fondo las vuelve a imponer la base de datos
// (disparadores): aunque aquí hubiera un error, no se podría publicar sin aprobación ni alterar históricos.
import { approveCommitmentSql, approveMethodologySql, methodologyId } from '@ag/commitments/approvals';
import { approveIndicatorSql } from '@ag/indicators/statements';
import { insertSql, sqlValue } from '@ag/indicators/sql';
import { canApprove, isAdmin, type AdminUser } from './admin-auth.ts';
import { groupCandidates, groupOf, loadCandidates } from './candidates-review.ts';
import { correctionPlan } from './corrections.ts';
import { loadBatches, publishBatchItemSql } from './batches.ts';
import { TASK_IDS } from './owner-tasks.ts';

export type ActionName =
  | 'aprobar_compromiso' | 'aprobar_y_publicar_compromiso' | 'publicar_compromiso' | 'rechazar_compromiso' | 'archivar_compromiso'
  | 'aprobar_metodologia' | 'aprobar_indicador' | 'aprobar_y_publicar_indicador'
  | 'revisar_alerta' | 'descartar_alerta' | 'alta_usuario'
  | 'aceptar_candidato' | 'rechazar_candidato' | 'duplicado_candidato'
  | 'aceptar_medida' | 'rechazar_medida' | 'declaracion_existente' | 'separar_repeticion'
  | 'moderar_sugerencia' | 'borrar_datos_sugerencia' | 'corregir_dato' | 'publicar_lote' | 'criterio_candidato' | 'revisar_publicacion'
  | 'publicar_noticia' | 'descartar_noticia' | 'retirar_noticia'
  | 'anotar_hito' | 'tarea_hecha' | 'aprobar_evaluacion' | 'rechazar_evaluacion';

export interface ActionInput {
  accion: string;
  objetivo: string;
  nota: string;
  extra: Record<string, string>;
}

export type ActionResult = { ok: true; message: string } | { ok: false; message: string };

const now = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;
const CODE = /^(PP|VOX|PPVOX|COAL|GOB)-[A-Z]{3}-\d{4}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;
const CANDIDATE = /^cand-[a-z]{2,10}-[0-9a-f]{16}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SUGGESTION_STATUS = ['en_revision', 'aceptada', 'rechazada', 'spam'];
const HITO_KINDS = ['convocatoria', 'elecciones', 'constitucion_cortes', 'investidura', 'toma_posesion', 'disolucion'];
const audit = (u: AdminUser, action: string, entity: string, id: string, note: string) =>
  insertSql('audit_log', { actor: u.id, action, entity, entity_id: id, note: note.slice(0, 1000) || null });

async function run(db: D1Database, statements: string[]): Promise<void> {
  await db.batch(statements.map((s) => db.prepare(s)));
}

/** Construye y ejecuta una acción. Devuelve un mensaje en lenguaje claro. */
export async function performAction(db: D1Database, user: AdminUser, input: ActionInput): Promise<ActionResult> {
  const { accion, objetivo, nota } = input;
  const needApprover = (): ActionResult | null => (canApprove(user) ? null : { ok: false, message: 'Tu rol (revisor) no permite aprobar ni publicar.' });
  try {
    switch (accion as ActionName) {
      case 'aprobar_compromiso':
      case 'aprobar_y_publicar_compromiso':
      case 'publicar_compromiso': {
        const deny = needApprover(); if (deny) return deny;
        if (!CODE.test(objetivo)) return { ok: false, message: 'Código de compromiso no válido.' };
        const before = await db.prepare('SELECT workflow_status FROM commitments WHERE public_code = ?').bind(objetivo).first<{ workflow_status: string }>();
        if (!before) return { ok: false, message: 'El compromiso no existe.' };
        await run(db, approveCommitmentSql(objetivo, user.id, accion !== 'aprobar_compromiso', nota || 'Aprobado desde el panel'));
        const after = await db.prepare('SELECT workflow_status FROM commitments WHERE public_code = ?').bind(objetivo).first<{ workflow_status: string }>();
        return { ok: true, message: `${objetivo}: ${before.workflow_status} → ${after?.workflow_status}.` };
      }
      case 'rechazar_compromiso': {
        const deny = needApprover(); if (deny) return deny;
        if (!CODE.test(objetivo)) return { ok: false, message: 'Código de compromiso no válido.' };
        if (nota.trim().length < 5) return { ok: false, message: 'Indica el motivo del rechazo.' };
        const id = objetivo.toLowerCase();
        await run(db, [
          `UPDATE commitments SET workflow_status = 'rechazado', updated_by = ${sqlValue(user.id)}, updated_at = ${now} WHERE id = ${sqlValue(id)} AND workflow_status IN ('candidato', 'en_revision');`,
          audit(user, 'rechazar', 'commitments', id, nota),
        ]);
        return { ok: true, message: `${objetivo} rechazado.` };
      }
      case 'archivar_compromiso': {
        const deny = needApprover(); if (deny) return deny;
        if (!CODE.test(objetivo)) return { ok: false, message: 'Código de compromiso no válido.' };
        if (nota.trim().length < 5) return { ok: false, message: 'Para archivar hay que indicar el motivo (se mostrará en el historial).' };
        const id = objetivo.toLowerCase();
        await run(db, [
          `UPDATE commitments SET workflow_status = 'archivado', archived_at = ${now}, archive_reason = ${sqlValue(nota.slice(0, 1000))}, updated_by = ${sqlValue(user.id)}, updated_at = ${now} WHERE id = ${sqlValue(id)} AND workflow_status <> 'archivado';`,
          audit(user, 'archivar', 'commitments', id, nota),
        ]);
        return { ok: true, message: `${objetivo} archivado.` };
      }
      case 'aprobar_metodologia': {
        const deny = needApprover(); if (deny) return deny;
        if (!CODE.test(objetivo)) return { ok: false, message: 'Código de compromiso no válido.' };
        const m = await db
          .prepare(`SELECT m.version FROM methodologies m WHERE m.commitment_id = ? AND NOT EXISTS (SELECT 1 FROM methodology_approvals a WHERE a.methodology_id = m.id) ORDER BY m.version DESC LIMIT 1`)
          .bind(objetivo.toLowerCase())
          .first<{ version: number }>();
        if (!m) return { ok: false, message: 'No hay ninguna metodología pendiente de aprobación para ese compromiso.' };
        await run(db, approveMethodologySql(objetivo, m.version, user.id, nota || 'Aprobada desde el panel'));
        return { ok: true, message: `Metodología ${methodologyId(objetivo, m.version)} aprobada.` };
      }
      case 'aprobar_indicador':
      case 'aprobar_y_publicar_indicador': {
        const deny = needApprover(); if (deny) return deny;
        if (!SLUG.test(objetivo)) return { ok: false, message: 'Indicador no válido.' };
        await run(db, approveIndicatorSql(objetivo, user.id, accion === 'aprobar_y_publicar_indicador', nota || 'Aprobado desde el panel'));
        return { ok: true, message: `Ficha ${objetivo} aprobada${accion === 'aprobar_y_publicar_indicador' ? ' y publicada' : ''}.` };
      }
      case 'revisar_alerta':
      case 'descartar_alerta': {
        if (objetivo.length > 300) return { ok: false, message: 'Alerta no válida.' };
        // Las alertas del Consejo de Ministros (0023) llegan con el prefijo «cm:»; las del BOE, sin prefijo.
        const isCm = objetivo.startsWith('cm:');
        const table = isCm ? 'cm_alerts' : 'boe_alerts';
        const alertId = isCm ? objetivo.slice(3) : objetivo;
        if (accion === 'descartar_alerta' && nota.trim().length < 5) return { ok: false, message: 'Indica por qué se descarta la alerta.' };
        const status = accion === 'revisar_alerta' ? 'revisada' : 'descartada';
        await run(db, [
          `UPDATE ${table} SET status = ${sqlValue(status)}, reviewed_by = ${sqlValue(user.id)}, reviewed_at = ${now}, review_note = ${sqlValue(nota.slice(0, 1000) || null)} WHERE id = ${sqlValue(alertId)} AND status = 'pendiente';`,
          audit(user, status === 'revisada' ? 'revisar_alerta' : 'descartar_alerta', table, alertId, nota),
        ]);
        return { ok: true, message: `Alerta marcada como ${status}.` };
      }
      case 'aceptar_medida':
      case 'rechazar_medida':
      case 'declaracion_existente': {
        // Revisión de una MEDIDA completa (todas sus frases y repeticiones). Ninguna acción publica nada.
        if (!CANDIDATE.test(objetivo)) return { ok: false, message: 'Medida no válida.' };
        const head = await db.prepare('SELECT party_id, status FROM candidates WHERE id = ?').bind(objetivo).first<{ party_id: string; status: string }>();
        if (!head) return { ok: false, message: 'La medida no existe.' };
        if (head.status !== 'pendiente') return { ok: false, message: 'Esa medida ya estaba revisada.' };
        const group = groupOf(groupCandidates(await loadCandidates(db, 'pendiente', head.party_id)), objetivo);
        if (!group) return { ok: false, message: 'La medida no existe.' };
        const pending = group.items.filter((r) => r.status === 'pendiente');
        const set = (id: string, fields: string) =>
          `UPDATE candidates SET ${fields}, reviewed_by = ${sqlValue(user.id)}, reviewed_at = ${now} WHERE id = ${sqlValue(id)} AND status = 'pendiente';`;
        const intentionNote = sqlValue('Intención dentro de la medida (no es compromiso)');
        let statements: string[];
        let message: string;
        if (accion === 'rechazar_medida') {
          if (nota.trim().length < 5) return { ok: false, message: 'Indica el motivo del rechazo de la medida.' };
          statements = pending.map((r) => set(r.id, `status = 'rechazado', review_note = ${sqlValue(nota.slice(0, 1000))}`));
          message = `Medida rechazada (${pending.length} frase${pending.length === 1 ? '' : 's'}).`;
        } else if (accion === 'aceptar_medida') {
          const main = group.headline;
          if (main.proposed_kind === 'intencion_politica') return { ok: false, message: 'Esta medida solo contiene intenciones (no son compromisos): recházala o revisa frase a frase.' };
          // Primero la principal (sin enlace propio), después sus declaraciones adicionales y por último las intenciones.
          statements = [
            set(main.id, `status = 'aceptado', duplicate_of_candidate = NULL, review_note = ${sqlValue(nota.slice(0, 1000) || 'Medida aceptada')}`),
            ...pending.filter((r) => r.id !== main.id && r.proposed_kind !== 'intencion_politica').map((r) =>
              set(r.id, `status = 'duplicado', duplicate_of_candidate = ${sqlValue(main.id)}, review_note = ${sqlValue('Otra declaración de la misma medida')}`)),
            ...pending.filter((r) => r.id !== main.id && r.proposed_kind === 'intencion_politica').map((r) => set(r.id, `status = 'rechazado', review_note = ${intentionNote}`)),
          ];
          message = `Medida aceptada: 1 principal y ${pending.length - 1} frase${pending.length === 2 ? '' : 's'} más guardadas como declaraciones o descartadas por ser intenciones.`;
        } else {
          const code = (input.extra['compromiso'] || group.existingCodes[0] || '').trim();
          if (!CODE.test(code) || !group.existingCodes.includes(code)) return { ok: false, message: 'Elige el compromiso registrado al que corresponde esta medida.' };
          const target = await db.prepare('SELECT id FROM commitments WHERE public_code = ?').bind(code).first<{ id: string }>();
          if (!target) return { ok: false, message: 'Ese compromiso no existe.' };
          statements = [
            ...pending.filter((r) => r.proposed_kind !== 'intencion_politica').map((r) =>
              set(r.id, `status = 'duplicado', possible_duplicate_of = ${sqlValue(target.id)}, review_note = ${sqlValue(`Otra declaración de ${code}`)}`)),
            ...pending.filter((r) => r.proposed_kind === 'intencion_politica').map((r) => set(r.id, `status = 'rechazado', review_note = ${intentionNote}`)),
          ];
          message = `Guardada como otra declaración de ${code} (no se crea una medida nueva).`;
        }
        await run(db, [...statements, audit(user, accion, 'candidates', objetivo, `${nota} [${pending.length} frases]`.trim())]);
        return { ok: true, message };
      }
      case 'corregir_dato': {
        // Corrección pública de un compromiso publicado o de una de sus citas (requisito: nunca se borra, se corrige a la vista).
        const deny = needApprover(); if (deny) return deny;
        const plan = await correctionPlan(db, objetivo, input.extra['campo'] ?? '', input.extra['valor'] ?? '', nota);
        if (!plan.ok) return plan;
        await run(db, [
          insertSql('corrections', { id: crypto.randomUUID(), entity: plan.entity, entity_id: plan.entityId, what_was: plan.whatWas, what_is: plan.whatIs, reason: nota.trim().slice(0, 1000), approved_by: user.id }),
          plan.update(user.id),
          audit(user, 'corregir', plan.entity, plan.entityId, `${plan.whatWas} → ${plan.whatIs}. Motivo: ${nota.trim()}`),
        ]);
        return { ok: true, message: `Corrección publicada en ${plan.code}: ${plan.whatIs}.` };
      }
      case 'publicar_lote': {
        // M-025: publica las fichas de un área que el propietario ha visto en la lista (solo esas y solo si siguen en revisión).
        const deny = needApprover(); if (deny) return deny;
        if (!SLUG.test(objetivo)) return { ok: false, message: 'Área no válida.' };
        const seen = new Set((input.extra['codigos'] ?? '').split(',').map((c) => c.trim()).filter((c) => CODE.test(c)));
        if (seen.size === 0) return { ok: false, message: 'No hay fichas seleccionadas.' };
        const batch = (await loadBatches(db)).find((b) => b.categoryId === objetivo);
        const items = (batch?.items ?? []).filter((i) => seen.has(i.public_code));
        if (items.length === 0) return { ok: false, message: 'Esas fichas ya no están en revisión (¿se publicaron ya?).' };
        const note = nota.trim() || 'Lote revisado y publicado desde el panel';
        const done: string[] = [];
        const failed: string[] = [];
        for (const it of items) {
          try {
            await run(db, publishBatchItemSql(it.public_code, it.pending_methodology, user.id, note));
            done.push(it.public_code);
          } catch (e) {
            failed.push(`${it.public_code}: ${(e as Error).message.replace(/^(D1_ERROR|Error):\s*/i, '').replace(/:\s*SQLITE_CONSTRAINT.*$/, '')}`);
          }
        }
        const msg = `Publicada${done.length === 1 ? '' : 's'} ${done.length} de ${items.length} ficha${items.length === 1 ? '' : 's'} de ${batch!.categoryName}.`;
        return failed.length ? { ok: false, message: `${msg} No se pudieron publicar: ${failed.join(' · ')}` } : { ok: true, message: msg };
      }
      case 'moderar_sugerencia': {
        // Buzón ciudadano: cualquier usuario activo modera (moderar no publica nada).
        if (!UUID.test(objetivo)) return { ok: false, message: 'Mensaje no válido.' };
        const estado = input.extra['estado'] ?? '';
        if (!SUGGESTION_STATUS.includes(estado)) return { ok: false, message: 'Estado no válido.' };
        if ((estado === 'rechazada' || estado === 'spam') && nota.trim().length < 3) return { ok: false, message: 'Indica el motivo.' };
        await run(db, [
          `UPDATE suggestions SET status = ${sqlValue(estado)}, moderated_by = ${sqlValue(user.id)}, moderated_at = ${now}, moderation_note = ${sqlValue(nota.slice(0, 1000) || null)} WHERE id = ${sqlValue(objetivo)};`,
          audit(user, `sugerencia_${estado}`, 'suggestions', objetivo, nota),
        ]);
        return { ok: true, message: `Mensaje marcado como ${estado.replace('_', ' ')}.` };
      }
      case 'borrar_datos_sugerencia': {
        if (!UUID.test(objetivo)) return { ok: false, message: 'Mensaje no válido.' };
        await run(db, [
          `UPDATE suggestions SET contact_email = NULL, ip_hash = NULL WHERE id = ${sqlValue(objetivo)};`,
          audit(user, 'borrar_datos_sugerencia', 'suggestions', objetivo, nota || 'Datos personales borrados'),
        ]);
        return { ok: true, message: 'Correo y huella de conexión borrados.' };
      }
      case 'revisar_publicacion': {
        // M-028: el propietario (o un editor) marca como revisadas fichas publicadas por delegación. Solo las que vio.
        const deny = needApprover(); if (deny) return deny;
        const seen = [...new Set((input.extra['codigos'] || objetivo).split(',').map((c) => c.trim()).filter((c) => CODE.test(c)))];
        if (seen.length === 0) return { ok: false, message: 'No hay fichas seleccionadas.' };
        const pending = await db.prepare(`SELECT commitment_id, public_code FROM v_pending_review`).all<{ commitment_id: string; public_code: string }>();
        const ids = pending.results.filter((p) => seen.includes(p.public_code));
        if (ids.length === 0) return { ok: false, message: 'Esas fichas ya estaban revisadas.' };
        const note = nota.trim().slice(0, 1000) || 'Revisada tras su publicación';
        await run(db, ids.flatMap((p) => [
          insertSql('commitment_reviews', { commitment_id: p.commitment_id, kind: 'revision_humana', user_id: user.id, note }),
          audit(user, 'revisar_publicacion', 'commitments', p.commitment_id, note),
        ]));
        return { ok: true, message: `${ids.length} ficha${ids.length === 1 ? '' : 's'} marcada${ids.length === 1 ? '' : 's'} como revisada${ids.length === 1 ? '' : 's'}.` };
      }
      case 'criterio_candidato': {
        // «Mi criterio»: instrucción para el asistente sobre una medida. No revisa ni publica nada. Vacía = borrar.
        if (!CANDIDATE.test(objetivo)) return { ok: false, message: 'Candidato no válido.' };
        const text = nota.trim().slice(0, 2000);
        await run(db, [
          text
            ? `UPDATE candidates SET owner_note = ${sqlValue(text)}, owner_note_by = ${sqlValue(user.id)}, owner_note_at = ${now} WHERE id = ${sqlValue(objetivo)} AND status = 'pendiente';`
            : `UPDATE candidates SET owner_note = NULL, owner_note_by = NULL, owner_note_at = NULL WHERE id = ${sqlValue(objetivo)} AND status = 'pendiente';`,
          audit(user, text ? 'criterio_candidato' : 'borrar_criterio_candidato', 'candidates', objetivo, text),
        ]);
        return { ok: true, message: text ? 'Criterio guardado: el asistente lo aplicará en la próxima revisión.' : 'Criterio borrado.' };
      }
      case 'separar_repeticion': {
        // La agrupación automática se equivocó: esta frase vuelve a ser una medida independiente.
        if (!CANDIDATE.test(objetivo)) return { ok: false, message: 'Candidato no válido.' };
        await run(db, [
          `UPDATE candidates SET duplicate_of_candidate = NULL WHERE id = ${sqlValue(objetivo)} AND status = 'pendiente';`,
          audit(user, 'separar_repeticion', 'candidates', objetivo, nota),
        ]);
        return { ok: true, message: 'Separada: ahora es una medida independiente.' };
      }
      case 'aceptar_candidato':
      case 'rechazar_candidato':
      case 'duplicado_candidato': {
        // Cualquier usuario activo puede revisar candidatos: aceptar uno no publica nada (solo pasa a preparar su ficha).
        if (!CANDIDATE.test(objetivo)) return { ok: false, message: 'Candidato no válido.' };
        const status = accion === 'aceptar_candidato' ? 'aceptado' : accion === 'rechazar_candidato' ? 'rechazado' : 'duplicado';
        if (status === 'rechazado' && nota.trim().length < 5) return { ok: false, message: 'Indica el motivo del rechazo (por ejemplo: «es una intención», «no es verificable»).' };
        const c = await db.prepare('SELECT status, possible_duplicate_of FROM candidates WHERE id = ?').bind(objetivo).first<{ status: string; possible_duplicate_of: string | null }>();
        if (!c) return { ok: false, message: 'El candidato no existe.' };
        if (c.status !== 'pendiente') return { ok: false, message: 'Ese candidato ya estaba revisado.' };
        if (status === 'duplicado' && !c.possible_duplicate_of && nota.trim().length < 5) return { ok: false, message: 'Indica de qué compromiso es duplicado.' };
        await run(db, [
          `UPDATE candidates SET status = ${sqlValue(status)}, reviewed_by = ${sqlValue(user.id)}, reviewed_at = ${now}, review_note = ${sqlValue(nota.slice(0, 1000) || null)} WHERE id = ${sqlValue(objetivo)} AND status = 'pendiente';`,
          audit(user, `candidato_${status}`, 'candidates', objetivo, nota),
        ]);
        return { ok: true, message: `Candidato marcado como ${status}.` };
      }
      case 'aprobar_evaluacion':
      case 'rechazar_evaluacion': {
        // Evaluaciones (0022): una persona aprueba (con sus pruebas) o rechaza (con motivo) cada propuesta.
        // La base de datos impide aprobar sin prueba oficial, antes de la toma de posesión o lo ya rechazado.
        const deny = needApprover(); if (deny) return deny;
        const ev = await db.prepare('SELECT id, public_code, status FROM v_pending_evaluations WHERE id = ?').bind(objetivo).first<{ id: string; public_code: string; status: string }>();
        if (!ev) return { ok: false, message: 'Esa propuesta no existe o ya está decidida.' };
        if (accion === 'rechazar_evaluacion') {
          if (nota.trim().length < 5) return { ok: false, message: 'Escriba el motivo del rechazo (al menos 5 caracteres).' };
          await run(db, [
            insertSql('evaluation_rejections', { evaluation_id: ev.id, rejected_by: user.id, reason: nota.trim().slice(0, 1000) }),
            audit(user, 'rechazar_evaluacion', 'evaluations', ev.id, nota),
          ]);
          return { ok: true, message: `Propuesta de ${ev.public_code} rechazada. Queda en el historial interno.` };
        }
        await run(db, [
          `UPDATE evidences SET approved_by = ${sqlValue(user.id)}, approved_at = ${now}, updated_at = ${now} WHERE approved_at IS NULL AND id IN (SELECT evidence_id FROM evaluation_evidences WHERE evaluation_id = ${sqlValue(ev.id)});`,
          insertSql('evaluation_approvals', { evaluation_id: ev.id, approved_by: user.id }),
          audit(user, 'aprobar_evaluacion', 'evaluations', ev.id, `${ev.status}. ${nota}`.trim()),
        ]);
        return { ok: true, message: `Evaluación de ${ev.public_code} aprobada: el compromiso pasa a «${ev.status.replaceAll('_', ' ')}».` };
      }
      case 'publicar_noticia':
      case 'descartar_noticia':
      case 'retirar_noticia': {
        // Noticias (0025): la búsqueda diaria deja borradores; una persona los publica (puede retocar el titular), descarta o retira.
        const deny = needApprover(); if (deny) return deny;
        if (!UUID.test(objetivo)) return { ok: false, message: 'Noticia no válida.' };
        const n = await db.prepare('SELECT status, headline FROM news_items WHERE id = ?').bind(objetivo).first<{ status: string; headline: string }>();
        if (!n) return { ok: false, message: 'La noticia no existe.' };
        const from = accion === 'retirar_noticia' ? 'publicada' : 'pendiente';
        if (n.status !== from) return { ok: false, message: `Esa noticia ya no está ${from}.` };
        if (accion === 'retirar_noticia' && nota.trim().length < 5) return { ok: false, message: 'Indica por qué se retira la noticia.' };
        const status = accion === 'publicar_noticia' ? 'publicada' : accion === 'descartar_noticia' ? 'descartada' : 'retirada';
        const headline = accion === 'publicar_noticia' ? ((input.extra['titular'] ?? '').replace(/\s+/g, ' ').trim() || n.headline) : n.headline;
        if (headline.length < 10 || headline.length > 200) return { ok: false, message: 'El titular debe tener entre 10 y 200 caracteres.' };
        await run(db, [
          `UPDATE news_items SET status = ${sqlValue(status)}, headline = ${sqlValue(headline)}, approved_by = ${sqlValue(user.id)}, approved_at = ${now}, decision_note = ${sqlValue(nota.trim().slice(0, 1000) || null)} WHERE id = ${sqlValue(objetivo)} AND status = ${sqlValue(from)};`,
          audit(user, accion, 'news_items', objetivo, `${headline}. ${nota}`.trim()),
        ]);
        return { ok: true, message: `Noticia ${status}.` };
      }
      case 'tarea_hecha': {
        // Tareas periódicas del propietario: «Hecho» queda registrado (no se puede deshacer ni borrar).
        const deny = needApprover(); if (deny) return deny;
        if (!TASK_IDS.has(objetivo)) return { ok: false, message: 'Tarea desconocida.' };
        await run(db, [
          insertSql('owner_task_log', { task_id: objetivo, user_id: user.id, note: nota.trim().slice(0, 1000) || null }),
          audit(user, 'tarea_hecha', 'owner_task_log', objetivo, nota),
        ]);
        return { ok: true, message: 'Tarea marcada como hecha. Volverá a aparecer cuando le toque.' };
      }
      case 'anotar_hito': {
        // M-031: el propietario anota los hitos de la legislatura (toma de posesión, investidura…) con su fuente oficial.
        // La toma de posesión pone en marcha el reloj del Gobierno y todos los plazos: solo un administrador.
        if (!isAdmin(user)) return { ok: false, message: 'Solo un administrador puede anotar hitos de la legislatura.' };
        const e = input.extra;
        const kind = e['tipo'] ?? '';
        const date = e['fecha'] ?? '';
        const st = e['estado'] ?? '';
        const desc = (e['descripcion'] ?? '').trim();
        const title = (e['fuente_titulo'] ?? '').trim();
        const url = (e['fuente_url'] ?? '').trim();
        const ref = (e['fuente_ref'] ?? '').trim();
        if (!HITO_KINDS.includes(kind)) return { ok: false, message: 'Tipo de hito no válido.' };
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return { ok: false, message: 'Fecha no válida (use el calendario).' };
        if (!['previsto', 'ocurrido'].includes(st)) return { ok: false, message: 'Indique si el hito está previsto u ocurrido.' };
        if (desc.length < 10 || desc.length > 500) return { ok: false, message: 'Escriba una descripción de 10 a 500 caracteres.' };
        if (title.length < 10 || title.length > 300) return { ok: false, message: 'Escriba el título de la fuente oficial (10 a 300 caracteres).' };
        let host = '';
        try { const u = new URL(url); host = u.protocol === 'https:' ? u.hostname : ''; } catch { /* no válida */ }
        if (!host) return { ok: false, message: 'El enlace de la fuente debe empezar por https://.' };
        if ((kind === 'toma_posesion' || kind === 'disolucion') && host !== 'www.boe.es') return { ok: false, message: 'La toma de posesión y la disolución deben enlazar al BOE (www.boe.es).' };
        if (ref && !/^BOE-[A-Z]-\d{4}-\d+$/.test(ref)) return { ok: false, message: 'La referencia del BOE debe tener la forma BOE-A-2026-12345 (o déjela vacía).' };
        if (st === 'ocurrido' && date > new Date().toISOString().slice(0, 10)) return { ok: false, message: 'Un hito ocurrido no puede tener fecha futura.' };
        const leg = await db.prepare(`SELECT value FROM settings WHERE key = 'legislatura_referencia'`).first<{ value: string }>();
        if (!leg?.value) return { ok: false, message: 'No hay legislatura de referencia configurada.' };
        const prev = kind === 'disolucion' ? null : await db
          .prepare('SELECT id FROM v_public_legislature_events WHERE legislature_id = ? AND kind = ?').bind(leg.value, kind).first<{ id: string }>();
        const id = `${leg.value.toLowerCase()}-${kind.replaceAll('_', '-')}-${crypto.randomUUID().slice(0, 8)}`;
        await run(db, [
          insertSql('legislature_events', {
            id, legislature_id: leg.value, kind, event_date: date, status: st, description: desc, source_title: title, source_url: url,
            source_ref: ref || null, revision_of: prev?.id ?? null, approved_by: user.id, approved_at: new Date().toISOString(),
          }),
          audit(user, 'anotar_hito', 'legislature_events', id, `${kind} ${date} (${st})${prev ? ` · sustituye a ${prev.id}` : ''}. ${nota}`.trim()),
        ]);
        return { ok: true, message: `Hito anotado: ${kind.replaceAll('_', ' ')} el ${date}${prev ? ' (sustituye al registro anterior, que se conserva en el historial)' : ''}.` };
      }
      case 'alta_usuario': {
        if (!isAdmin(user)) return { ok: false, message: 'Solo un administrador puede dar de alta usuarios.' };
        const email = (input.extra['email'] ?? '').trim().toLowerCase();
        const name = (input.extra['nombre'] ?? '').trim();
        const role = input.extra['rol'] ?? '';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { ok: false, message: 'Correo no válido.' };
        if (name.length < 2 || name.length > 100) return { ok: false, message: 'Nombre no válido.' };
        if (!['revisor', 'editor', 'admin'].includes(role)) return { ok: false, message: 'Rol no válido.' };
        const id = `u-${crypto.randomUUID().slice(0, 8)}`;
        await run(db, [insertSql('users', { id, email, name, role }), audit(user, 'crear_usuario', 'users', id, `rol ${role}`)]);
        return { ok: true, message: `Usuario ${name} dado de alta como ${role}.` };
      }
      default:
        return { ok: false, message: 'Acción desconocida.' };
    }
  } catch (e) {
    // Los disparadores de la base de datos devuelven mensajes en español: se muestran tal cual.
    const msg = (e as Error).message.replace(/^(D1_ERROR|Error):\s*/i, '').replace(/:\s*SQLITE_CONSTRAINT.*$/, '');
    return { ok: false, message: `No se ha podido completar: ${msg}` };
  }
}
