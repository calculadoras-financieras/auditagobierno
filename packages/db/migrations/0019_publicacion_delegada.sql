-- 0019 · Publicación delegada y revisión posterior (decisión M-028 del propietario, 01-12-2026).
-- El propietario ordena publicar directamente las fichas preparadas por el asistente y revisarlas después.
-- Para que nadie confunda esas fichas con las revisadas por una persona antes de publicarse, se registra:
--   · 'publicacion_delegada': publicada por el asistente con autorización expresa del propietario (user_id = quien autoriza);
--   · 'revision_humana': el propietario (o un editor) la ha revisado después.
-- La web muestra «pendiente de revisión» mientras haya publicación delegada sin revisión posterior.
-- Registro de solo inserción: nada se modifica ni se borra.
CREATE TABLE commitment_reviews (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  commitment_id TEXT NOT NULL REFERENCES commitments(id),
  kind          TEXT NOT NULL CHECK (kind IN ('publicacion_delegada', 'revision_humana')),
  user_id       TEXT NOT NULL REFERENCES users(id),
  at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  note          TEXT CHECK (note IS NULL OR length(note) <= 1000)
);
CREATE INDEX idx_commitment_reviews ON commitment_reviews (commitment_id, kind);

CREATE TRIGGER trg_commitment_reviews_user BEFORE INSERT ON commitment_reviews
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo autoriza o revisa publicaciones')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.user_id AND role IN ('editor', 'admin') AND active = 1);
  SELECT RAISE(ABORT, 'Solo se registran fichas publicadas')
  WHERE (SELECT workflow_status FROM commitments WHERE id = NEW.commitment_id) <> 'publicado';
END;
CREATE TRIGGER trg_commitment_reviews_no_update BEFORE UPDATE ON commitment_reviews
BEGIN SELECT RAISE(ABORT, 'El registro de revisiones no se modifica'); END;
CREATE TRIGGER trg_commitment_reviews_no_delete BEFORE DELETE ON commitment_reviews
BEGIN SELECT RAISE(ABORT, 'El registro de revisiones no se borra'); END;

-- Fichas publicadas por delegación que aún no ha revisado una persona.
CREATE VIEW v_pending_review AS
SELECT c.id AS commitment_id, c.public_code, MIN(d.at) AS delegated_at
FROM commitments c JOIN commitment_reviews d ON d.commitment_id = c.id AND d.kind = 'publicacion_delegada'
WHERE c.workflow_status = 'publicado'
  AND NOT EXISTS (SELECT 1 FROM commitment_reviews r WHERE r.commitment_id = c.id AND r.kind = 'revision_humana' AND r.at >= d.at)
GROUP BY c.id, c.public_code;
