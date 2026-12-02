-- 0021 · Registro de actualización de cada dato y tareas periódicas del propietario (petición del 02-12-2026).
--  · indicator_refresh: control PROPIO de cada indicador (cada cuánto se comprueba la fuente, calendario del organismo,
--    antigüedad máxima del último dato antes de avisar y tarea del propietario si la fuente no es automática).
--    Es configuración: se sincroniza desde el catálogo de conectores en cada ejecución.
--  · owner_task_log: cada vez que el propietario (o un editor) marca una tarea periódica como hecha. Solo inserción.
CREATE TABLE indicator_refresh (
  indicator_id  TEXT PRIMARY KEY REFERENCES indicators(id),
  check_every   TEXT NOT NULL CHECK (check_every IN ('diaria', 'semanal', 'quincenal', 'mensual')),
  calendar      TEXT NOT NULL,
  max_age_days  INTEGER NOT NULL CHECK (max_age_days > 0),
  owner_task    TEXT,
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE owner_task_log (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id   TEXT NOT NULL CHECK (task_id GLOB '[a-z0-9-]*' AND length(task_id) BETWEEN 3 AND 60),
  user_id   TEXT NOT NULL REFERENCES users(id),
  done_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  note      TEXT CHECK (note IS NULL OR length(note) <= 1000)
);
CREATE INDEX idx_owner_task_log ON owner_task_log (task_id, done_at);
CREATE TRIGGER trg_owner_task_log_user BEFORE INSERT ON owner_task_log
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo marca tareas como hechas')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.user_id AND role IN ('editor', 'admin') AND active = 1);
END;
CREATE TRIGGER trg_owner_task_log_no_update BEFORE UPDATE ON owner_task_log
BEGIN SELECT RAISE(ABORT, 'El registro de tareas no se modifica'); END;
CREATE TRIGGER trg_owner_task_log_no_delete BEFORE DELETE ON owner_task_log
BEGIN SELECT RAISE(ABORT, 'El registro de tareas no se borra'); END;

-- Estado de actualización de cada indicador activo: control, última comprobación, último error y último dato.
CREATE VIEW v_data_refresh_status AS
SELECT
  i.id, i.name, i.organism, i.periodicity, i.category_id,
  (i.approved_at IS NOT NULL) AS approved, (i.published_at IS NOT NULL) AS published,
  r.check_every, r.calendar, r.max_age_days, r.owner_task,
  (SELECT MAX(f.finished_at) FROM fetch_runs f WHERE f.job = 'indicator:' || i.id AND f.status = 'ok') AS last_ok_at,
  (SELECT f.status FROM fetch_runs f WHERE f.job = 'indicator:' || i.id AND f.finished_at IS NOT NULL ORDER BY f.finished_at DESC LIMIT 1) AS last_status,
  (SELECT f.error FROM fetch_runs f WHERE f.job = 'indicator:' || i.id AND f.finished_at IS NOT NULL ORDER BY f.finished_at DESC LIMIT 1) AS last_error,
  (SELECT f.finished_at FROM fetch_runs f WHERE f.job = 'indicator:' || i.id AND f.finished_at IS NOT NULL ORDER BY f.finished_at DESC LIMIT 1) AS last_run_at,
  (SELECT o.period FROM v_observations_current o WHERE o.indicator_id = i.id ORDER BY o.period_end DESC LIMIT 1) AS latest_period,
  (SELECT MAX(o.period_end) FROM v_observations_current o WHERE o.indicator_id = i.id) AS latest_period_end,
  (SELECT MAX(o.captured_at) FROM v_observations_current o WHERE o.indicator_id = i.id) AS latest_captured_at
FROM indicators i LEFT JOIN indicator_refresh r ON r.indicator_id = i.id
WHERE i.active = 1;
