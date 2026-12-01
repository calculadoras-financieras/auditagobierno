-- 0015 · Fase 15: reglas del buzón ciudadano (decisión M-023 del propietario). Solo añade reglas.

-- Lo que escribe el ciudadano no se modifica (se conserva tal cual lo envió).
CREATE TRIGGER trg_suggestions_content_immutable BEFORE UPDATE OF body, source_url, kind, created_at ON suggestions
BEGIN
  SELECT RAISE(ABORT, 'El contenido de una sugerencia no se modifica');
END;

-- Los datos personales solo pueden BORRARSE (dejar en blanco), nunca cambiarse ni añadirse después del envío.
CREATE TRIGGER trg_suggestions_personal_only_erase BEFORE UPDATE OF contact_email, ip_hash ON suggestions
WHEN (NEW.contact_email IS NOT NULL AND NEW.contact_email IS NOT OLD.contact_email)
  OR (NEW.ip_hash IS NOT NULL AND NEW.ip_hash IS NOT OLD.ip_hash)
BEGIN
  SELECT RAISE(ABORT, 'Los datos personales de una sugerencia solo se pueden borrar');
END;

-- Moderar exige un usuario activo y fecha; rechazar o marcar como spam exige el motivo.
CREATE TRIGGER trg_suggestions_moderation BEFORE UPDATE OF status ON suggestions
WHEN NEW.status <> OLD.status
BEGIN
  SELECT RAISE(ABORT, 'La sugerencia debe moderarla un usuario activo')
  WHERE NEW.moderated_at IS NULL OR NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.moderated_by AND active = 1);
  SELECT RAISE(ABORT, 'Para rechazar una sugerencia o marcarla como spam hay que indicar el motivo')
  WHERE NEW.status IN ('rechazada', 'spam') AND length(trim(coalesce(NEW.moderation_note, ''))) < 3;
END;

-- El plazo de borrado se fija al recibirla y no se alarga.
CREATE TRIGGER trg_suggestions_purge_fixed BEFORE UPDATE OF purge_after ON suggestions
WHEN NEW.purge_after > OLD.purge_after
BEGIN
  SELECT RAISE(ABORT, 'El plazo de borrado de los datos personales no se puede alargar');
END;

CREATE INDEX idx_suggestions_iphash ON suggestions (ip_hash, created_at);
CREATE INDEX idx_suggestions_purge ON suggestions (purge_after);
