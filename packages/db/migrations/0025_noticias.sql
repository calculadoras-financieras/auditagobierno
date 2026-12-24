-- 0025 · Noticias (petición del propietario, 23-12-2026): apartado diario en la portada con dos secciones.
--  · promesa:  un paso oficial en una promesa concreta (siempre enlazada a su ficha). Solo a partir de la toma de posesión.
--  · gobierno: hechos relevantes sobre la formación y la composición del Gobierno y de las Cortes.
-- Regla 3: lo que encuentra la búsqueda diaria (o prepara el asistente) entra como «pendiente»; solo una persona lo publica.
-- Regla 14: se guarda un titular propio y breve con el enlace al medio; nunca el texto de la noticia.
CREATE TABLE news_items (
  id             TEXT PRIMARY KEY,
  section        TEXT NOT NULL CHECK (section IN ('promesa', 'gobierno')),
  news_date      TEXT NOT NULL CHECK (news_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  headline       TEXT NOT NULL CHECK (length(headline) BETWEEN 10 AND 200),
  source_name    TEXT NOT NULL CHECK (length(source_name) BETWEEN 2 AND 80),
  source_url     TEXT NOT NULL CHECK (source_url LIKE 'https://%' AND length(source_url) <= 1000),
  source_kind    TEXT NOT NULL CHECK (source_kind IN ('oficial', 'prensa')),
  original_title TEXT,                         -- titular del medio, solo para quien revisa (no se muestra en público)
  commitment_id  TEXT REFERENCES commitments(id),
  detected_by    TEXT NOT NULL CHECK (detected_by IN ('regla', 'asistente', 'persona')),
  status         TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'publicada', 'descartada', 'retirada')),
  approved_by    TEXT REFERENCES users(id),    -- quien decidió (publicar, descartar o retirar)
  approved_at    TEXT,
  decision_note  TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (section = 'gobierno' OR commitment_id IS NOT NULL),
  CHECK (status = 'pendiente' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE UNIQUE INDEX idx_news_items_source ON news_items (source_url, IFNULL(commitment_id, ''));
CREATE INDEX idx_news_items_public ON news_items (status, news_date);

CREATE TRIGGER trg_news_items_insert BEFORE INSERT ON news_items
BEGIN
  SELECT RAISE(ABORT, 'Una noticia nueva siempre entra como pendiente') WHERE NEW.status <> 'pendiente';
END;

CREATE TRIGGER trg_news_items_update BEFORE UPDATE ON news_items
BEGIN
  SELECT RAISE(ABORT, 'Una noticia descartada o retirada no se modifica') WHERE OLD.status IN ('descartada', 'retirada');
  SELECT RAISE(ABORT, 'Una noticia publicada no se modifica: solo se puede retirar')
  WHERE OLD.status = 'publicada' AND (NEW.status <> 'retirada' OR NEW.headline <> OLD.headline OR NEW.section <> OLD.section);
  SELECT RAISE(ABORT, 'Paso no permitido') WHERE OLD.status = 'pendiente' AND NEW.status = 'retirada';
  SELECT RAISE(ABORT, 'La fuente, la fecha y el origen de una noticia no se cambian')
  WHERE NEW.source_url <> OLD.source_url OR NEW.news_date <> OLD.news_date OR NEW.source_name <> OLD.source_name
     OR NEW.source_kind <> OLD.source_kind OR NEW.detected_by <> OLD.detected_by OR NEW.commitment_id IS NOT OLD.commitment_id
     OR NEW.original_title IS NOT OLD.original_title;
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo decide sobre las noticias')
  WHERE NEW.status <> OLD.status AND NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
  SELECT RAISE(ABORT, 'La promesa enlazada no está publicada')
  WHERE NEW.status = 'publicada' AND NEW.commitment_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM commitments c WHERE c.id = NEW.commitment_id AND c.workflow_status = 'publicado');
  -- Nada anterior a la toma de posesión es atribuible a este Gobierno.
  SELECT RAISE(ABORT, 'No puede haber avances en promesas antes de la toma de posesión del Gobierno')
  WHERE NEW.status = 'publicada' AND NEW.section = 'promesa' AND NOT EXISTS (
    SELECT 1 FROM v_public_legislature_events e
     WHERE e.kind = 'toma_posesion' AND e.status = 'ocurrido' AND e.event_date <= NEW.news_date
       AND e.legislature_id = (SELECT value FROM settings WHERE key = 'legislatura_referencia'));
END;

CREATE TRIGGER trg_news_items_no_delete BEFORE DELETE ON news_items
BEGIN SELECT RAISE(ABORT, 'Las noticias no se borran: se retiran'); END;

CREATE VIEW v_public_news AS
SELECT n.id, n.section, n.news_date, n.headline, n.source_name, n.source_url, n.source_kind, n.approved_at,
       c.public_code, c.normalized_text AS commitment_text, c.category_id
FROM news_items n LEFT JOIN commitments c ON c.id = n.commitment_id
WHERE n.status = 'publicada';
