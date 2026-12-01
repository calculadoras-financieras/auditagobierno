-- 0018 · «Mi criterio»: instrucciones del propietario al asistente sobre una medida candidata.
-- No revisa ni publica nada: es una nota para que el asistente rehaga la propuesta (por ejemplo, «esta frase es
-- abstracta; la medida concreta es la siguiente»). Solo añade columnas y reglas. No modifica datos.
ALTER TABLE candidates ADD COLUMN owner_note TEXT CHECK (owner_note IS NULL OR length(owner_note) <= 2000);
ALTER TABLE candidates ADD COLUMN owner_note_by TEXT REFERENCES users(id);
ALTER TABLE candidates ADD COLUMN owner_note_at TEXT;

CREATE TRIGGER trg_candidates_owner_note BEFORE UPDATE OF owner_note, owner_note_by, owner_note_at ON candidates
BEGIN
  SELECT RAISE(ABORT, 'Un candidato ya revisado no admite más instrucciones')
  WHERE OLD.status <> 'pendiente';
  SELECT RAISE(ABORT, 'La instrucción debe registrar qué usuario activo la escribe y cuándo')
  WHERE NEW.owner_note IS NOT NULL AND (NEW.owner_note_at IS NULL
    OR NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.owner_note_by AND active = 1));
END;
