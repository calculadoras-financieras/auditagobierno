-- 0005 · Reglas de integridad que la propia base de datos hace cumplir
-- Aunque la aplicación tuviera un error, estas reglas impiden:
--   · publicar sin aprobación humana o sin evidencia,
--   · atribuir a un partido declaraciones de otro,
--   · modificar o borrar históricos (observaciones, evaluaciones, auditoría, correcciones),
--   · sustituir la URL original de una evidencia,
--   · evaluar sin metodología aprobada o cambiar un estado sin evaluación aprobada.

-- ───────────────────────── Aprobadores válidos ─────────────────────────
-- Solo usuarios activos con rol editor o admin pueden aprobar.

CREATE TRIGGER trg_commitments_approver_ins BEFORE INSERT ON commitments
WHEN NEW.approved_by IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_commitments_approver_upd BEFORE UPDATE OF approved_by ON commitments
WHEN NEW.approved_by IS NOT NULL AND NEW.approved_by IS NOT OLD.approved_by
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_statements_approver_ins BEFORE INSERT ON statements
WHEN NEW.approved_by IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_statements_approver_upd BEFORE UPDATE OF approved_by ON statements
WHEN NEW.approved_by IS NOT NULL AND NEW.approved_by IS NOT OLD.approved_by
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_evidences_approver_ins BEFORE INSERT ON evidences
WHEN NEW.approved_by IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_evidences_approver_upd BEFORE UPDATE OF approved_by ON evidences
WHEN NEW.approved_by IS NOT NULL AND NEW.approved_by IS NOT OLD.approved_by
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_indicators_approver_ins BEFORE INSERT ON indicators
WHEN NEW.approved_by IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_indicators_approver_upd BEFORE UPDATE OF approved_by ON indicators
WHEN NEW.approved_by IS NOT NULL AND NEW.approved_by IS NOT OLD.approved_by
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_methodology_approvals_role BEFORE INSERT ON methodology_approvals
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_evaluation_approvals_role BEFORE INSERT ON evaluation_approvals
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

CREATE TRIGGER trg_corrections_role BEFORE INSERT ON corrections
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede aprobar una corrección')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
END;

-- Confirmar relaciones o revisar candidatos: cualquier usuario activo (revisor incluido).
CREATE TRIGGER trg_relations_confirmer BEFORE UPDATE OF confirmed_by ON commitment_relations
WHEN NEW.confirmed_by IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'La relación debe confirmarla un usuario activo')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.confirmed_by AND active = 1);
END;

CREATE TRIGGER trg_relations_confirmer_ins BEFORE INSERT ON commitment_relations
WHEN NEW.confirmed_by IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'La relación debe confirmarla un usuario activo')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.confirmed_by AND active = 1);
END;

-- ───────────────────────── Compromisos: flujo de publicación ─────────────────────────

CREATE TRIGGER trg_commitments_new_not_approved BEFORE INSERT ON commitments
WHEN NEW.workflow_status IN ('aprobado', 'publicado')
BEGIN
  SELECT RAISE(ABORT, 'Un compromiso nuevo debe pasar por revisión antes de aprobarse o publicarse');
END;

CREATE TRIGGER trg_commitments_new_status BEFORE INSERT ON commitments
WHEN NEW.evaluation_status <> 'no_evaluable'
BEGIN
  SELECT RAISE(ABORT, 'El estado de cumplimiento solo puede venir de una evaluación aprobada');
END;

CREATE TRIGGER trg_commitments_approve_from_review BEFORE UPDATE OF workflow_status ON commitments
WHEN NEW.workflow_status = 'aprobado' AND OLD.workflow_status <> 'aprobado'
BEGIN
  SELECT RAISE(ABORT, 'Solo se puede aprobar un compromiso que está en revisión')
  WHERE OLD.workflow_status <> 'en_revision';
END;

CREATE TRIGGER trg_commitments_publish BEFORE UPDATE OF workflow_status ON commitments
WHEN NEW.workflow_status = 'publicado' AND OLD.workflow_status <> 'publicado'
BEGIN
  SELECT RAISE(ABORT, 'Solo se puede publicar un compromiso aprobado')
  WHERE OLD.workflow_status <> 'aprobado';

  SELECT RAISE(ABORT, 'El compromiso no tiene ningún partido asignado')
  WHERE NOT EXISTS (SELECT 1 FROM commitment_parties WHERE commitment_id = NEW.id);

  -- Cada partido responsable necesita su propia declaración aprobada, con evidencia verificada.
  SELECT RAISE(ABORT, 'Cada partido del compromiso necesita una declaración propia aprobada y con evidencia')
  WHERE EXISTS (
    SELECT 1 FROM commitment_parties cp
    WHERE cp.commitment_id = NEW.id
      AND NOT EXISTS (
        SELECT 1 FROM statements s
        WHERE s.commitment_id = NEW.id
          AND s.party_id = cp.party_id
          AND s.statement_kind IN ('promesa_explicita', 'compromiso_condicionado', 'objetivo_general')
          AND s.approved_at IS NOT NULL
          AND s.evidence_id IS NOT NULL
          AND s.verification_status IN ('verificado', 'fuente_secundaria')));
END;

-- El estado de cumplimiento solo puede coincidir con la última evaluación aprobada.
CREATE TRIGGER trg_commitments_status_from_evaluation BEFORE UPDATE OF evaluation_status ON commitments
WHEN NEW.evaluation_status IS NOT OLD.evaluation_status
BEGIN
  SELECT RAISE(ABORT, 'El estado de cumplimiento solo puede venir de una evaluación aprobada')
  WHERE (SELECT e.status FROM evaluations e
           JOIN evaluation_approvals a ON a.evaluation_id = e.id
          WHERE e.commitment_id = NEW.id
          ORDER BY e.evaluated_at DESC, e.id DESC LIMIT 1) IS NOT NEW.evaluation_status;
END;

CREATE TRIGGER trg_commitments_no_delete BEFORE DELETE ON commitments
BEGIN
  SELECT RAISE(ABORT, 'Los compromisos no se borran: se archivan con motivo');
END;

-- Historial público y automático de cada cambio.
CREATE TRIGGER trg_commitments_history AFTER UPDATE ON commitments
BEGIN
  INSERT INTO commitment_history (commitment_id, changed_by, snapshot_before, snapshot_after)
  VALUES (
    OLD.id,
    NEW.updated_by,
    json_object('public_code', OLD.public_code, 'origin', OLD.origin, 'normalized_text', OLD.normalized_text,
                'category_id', OLD.category_id, 'subcategory_id', OLD.subcategory_id,
                'commitment_type', OLD.commitment_type, 'objective', OLD.objective,
                'deadline_date', OLD.deadline_date, 'deadline_text', OLD.deadline_text,
                'territorial_scope', OLD.territorial_scope, 'competent_administration', OLD.competent_administration,
                'responsibility', OLD.responsibility, 'condition_text', OLD.condition_text,
                'legislature_id', OLD.legislature_id, 'evaluation_status', OLD.evaluation_status,
                'workflow_status', OLD.workflow_status, 'approved_by', OLD.approved_by,
                'published_at', OLD.published_at, 'archived_at', OLD.archived_at, 'archive_reason', OLD.archive_reason),
    json_object('public_code', NEW.public_code, 'origin', NEW.origin, 'normalized_text', NEW.normalized_text,
                'category_id', NEW.category_id, 'subcategory_id', NEW.subcategory_id,
                'commitment_type', NEW.commitment_type, 'objective', NEW.objective,
                'deadline_date', NEW.deadline_date, 'deadline_text', NEW.deadline_text,
                'territorial_scope', NEW.territorial_scope, 'competent_administration', NEW.competent_administration,
                'responsibility', NEW.responsibility, 'condition_text', NEW.condition_text,
                'legislature_id', NEW.legislature_id, 'evaluation_status', NEW.evaluation_status,
                'workflow_status', NEW.workflow_status, 'approved_by', NEW.approved_by,
                'published_at', NEW.published_at, 'archived_at', NEW.archived_at, 'archive_reason', NEW.archive_reason));
END;

-- ───────────────────────── Declaraciones: atribución ─────────────────────────
-- Nunca se atribuye a un partido lo que dijo otro.

CREATE TRIGGER trg_statements_party_ins BEFORE INSERT ON statements
WHEN NEW.commitment_id IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'El partido de la declaración no es responsable de ese compromiso')
  WHERE NOT EXISTS (SELECT 1 FROM commitment_parties WHERE commitment_id = NEW.commitment_id AND party_id = NEW.party_id);
END;

CREATE TRIGGER trg_statements_party_upd BEFORE UPDATE OF commitment_id, party_id ON statements
WHEN NEW.commitment_id IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'El partido de la declaración no es responsable de ese compromiso')
  WHERE NOT EXISTS (SELECT 1 FROM commitment_parties WHERE commitment_id = NEW.commitment_id AND party_id = NEW.party_id);
END;

-- Quitar un partido de un compromiso que tiene declaraciones suyas rompería la atribución.
CREATE TRIGGER trg_commitment_parties_no_orphan BEFORE DELETE ON commitment_parties
BEGIN
  SELECT RAISE(ABORT, 'Ese partido tiene declaraciones vinculadas al compromiso')
  WHERE EXISTS (SELECT 1 FROM statements WHERE commitment_id = OLD.commitment_id AND party_id = OLD.party_id);
END;

CREATE TRIGGER trg_statements_no_delete_approved BEFORE DELETE ON statements
WHEN OLD.approved_at IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Una declaración aprobada no se borra');
END;

-- ───────────────────────── Evidencias ─────────────────────────

CREATE TRIGGER trg_evidences_url_immutable BEFORE UPDATE OF original_url, sha256 ON evidences
WHEN NEW.original_url IS NOT OLD.original_url OR (OLD.sha256 IS NOT NULL AND NEW.sha256 IS NOT OLD.sha256)
BEGIN
  SELECT RAISE(ABORT, 'La URL original y la huella de una evidencia no se pueden cambiar; registre una evidencia nueva');
END;

CREATE TRIGGER trg_evidences_no_delete_approved BEFORE DELETE ON evidences
WHEN OLD.approved_at IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Una evidencia aprobada no se borra; marque el enlace como no disponible');
END;

-- ───────────────────────── Indicadores y observaciones ─────────────────────────

CREATE TRIGGER trg_indicators_no_delete_published BEFORE DELETE ON indicators
WHEN OLD.published_at IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Un indicador publicado no se borra; desactívelo');
END;

CREATE TRIGGER trg_observations_no_update BEFORE UPDATE ON observations
BEGIN
  SELECT RAISE(ABORT, 'Las observaciones son inmutables; registre una revisión nueva');
END;

CREATE TRIGGER trg_observations_no_delete BEFORE DELETE ON observations
BEGIN
  SELECT RAISE(ABORT, 'Las observaciones no se borran');
END;

CREATE TRIGGER trg_observations_revision_same_period BEFORE INSERT ON observations
WHEN NEW.revision_of IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Una revisión debe referirse al mismo indicador y periodo')
  WHERE NOT EXISTS (SELECT 1 FROM observations o
                     WHERE o.id = NEW.revision_of AND o.indicator_id = NEW.indicator_id AND o.period = NEW.period);
END;

-- ───────────────────────── Metodologías y evaluaciones ─────────────────────────

CREATE TRIGGER trg_methodologies_frozen BEFORE UPDATE ON methodologies
WHEN EXISTS (SELECT 1 FROM methodology_approvals WHERE methodology_id = OLD.id)
 AND (NEW.description_plain IS NOT OLD.description_plain
      OR NEW.formula_json IS NOT OLD.formula_json
      OR NEW.criteria_json IS NOT OLD.criteria_json
      OR NEW.version IS NOT OLD.version
      OR NEW.commitment_id IS NOT OLD.commitment_id
      OR NEW.commitment_type IS NOT OLD.commitment_type)
BEGIN
  SELECT RAISE(ABORT, 'Una metodología aprobada no se modifica; cree una versión nueva');
END;

CREATE TRIGGER trg_methodologies_no_delete_approved BEFORE DELETE ON methodologies
WHEN EXISTS (SELECT 1 FROM methodology_approvals WHERE methodology_id = OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'Una metodología aprobada no se borra');
END;

CREATE TRIGGER trg_evaluations_require_methodology BEFORE INSERT ON evaluations
BEGIN
  SELECT RAISE(ABORT, 'La metodología no corresponde a este compromiso')
  WHERE NOT EXISTS (SELECT 1 FROM methodologies WHERE id = NEW.methodology_id AND commitment_id = NEW.commitment_id);

  SELECT RAISE(ABORT, 'No se puede evaluar sin una metodología aprobada')
  WHERE NOT EXISTS (SELECT 1 FROM methodology_approvals WHERE methodology_id = NEW.methodology_id);

  SELECT RAISE(ABORT, 'Esa metodología ha sido sustituida por una versión posterior')
  WHERE (SELECT superseded_by FROM methodologies WHERE id = NEW.methodology_id) IS NOT NULL;
END;

CREATE TRIGGER trg_evaluations_no_update BEFORE UPDATE ON evaluations
BEGIN
  SELECT RAISE(ABORT, 'Las evaluaciones son históricas e inmutables; registre una nueva');
END;

CREATE TRIGGER trg_evaluations_no_delete BEFORE DELETE ON evaluations
BEGIN
  SELECT RAISE(ABORT, 'Las evaluaciones no se borran');
END;

-- Al aprobar una evaluación, el compromiso toma el estado de la última evaluación aprobada.
CREATE TRIGGER trg_evaluation_approvals_apply AFTER INSERT ON evaluation_approvals
BEGIN
  UPDATE commitments
     SET evaluation_status = (SELECT e.status FROM evaluations e
                                JOIN evaluation_approvals a ON a.evaluation_id = e.id
                               WHERE e.commitment_id = commitments.id
                               ORDER BY e.evaluated_at DESC, e.id DESC LIMIT 1),
         last_evaluated_at = (SELECT e.evaluated_at FROM evaluations e
                                JOIN evaluation_approvals a ON a.evaluation_id = e.id
                               WHERE e.commitment_id = commitments.id
                               ORDER BY e.evaluated_at DESC, e.id DESC LIMIT 1),
         updated_by = 'system:evaluacion',
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
   WHERE id = (SELECT commitment_id FROM evaluations WHERE id = NEW.evaluation_id);
END;

-- ───────────────────────── Registros de solo inserción ─────────────────────────

CREATE TRIGGER trg_methodology_approvals_no_update BEFORE UPDATE ON methodology_approvals
BEGIN SELECT RAISE(ABORT, 'Las aprobaciones no se modifican'); END;
CREATE TRIGGER trg_methodology_approvals_no_delete BEFORE DELETE ON methodology_approvals
BEGIN SELECT RAISE(ABORT, 'Las aprobaciones no se borran'); END;

CREATE TRIGGER trg_evaluation_approvals_no_update BEFORE UPDATE ON evaluation_approvals
BEGIN SELECT RAISE(ABORT, 'Las aprobaciones no se modifican'); END;
CREATE TRIGGER trg_evaluation_approvals_no_delete BEFORE DELETE ON evaluation_approvals
BEGIN SELECT RAISE(ABORT, 'Las aprobaciones no se borran'); END;

CREATE TRIGGER trg_audit_log_no_update BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'El registro de auditoría es de solo inserción'); END;
CREATE TRIGGER trg_audit_log_no_delete BEFORE DELETE ON audit_log
BEGIN SELECT RAISE(ABORT, 'El registro de auditoría es de solo inserción'); END;

CREATE TRIGGER trg_corrections_no_update BEFORE UPDATE ON corrections
BEGIN SELECT RAISE(ABORT, 'Las correcciones publicadas no se modifican'); END;
CREATE TRIGGER trg_corrections_no_delete BEFORE DELETE ON corrections
BEGIN SELECT RAISE(ABORT, 'Las correcciones publicadas no se borran'); END;

CREATE TRIGGER trg_commitment_history_no_update BEFORE UPDATE ON commitment_history
BEGIN SELECT RAISE(ABORT, 'El historial no se modifica'); END;
CREATE TRIGGER trg_commitment_history_no_delete BEFORE DELETE ON commitment_history
BEGIN SELECT RAISE(ABORT, 'El historial no se borra'); END;
