-- 0026 · Publicación automática de datos claros (M-040, petición del propietario, 24-12-2026).
-- Lo que sale de una fuente oficial y no requiere interpretar se publica sin esperar a nadie. Queda firmado por este
-- usuario del sistema, para que el registro nunca diga que una persona revisó lo que no ha visto.
-- El correo termina en .invalid: nadie puede entrar en el panel con esta cuenta.
INSERT OR IGNORE INTO users (id, email, name, role, active)
VALUES ('u-automatico', 'automatico@revisandopromesas.invalid', 'Publicación automática', 'editor', 1);
