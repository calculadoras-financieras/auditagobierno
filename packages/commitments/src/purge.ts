// Borrado programado de datos personales del buzón ciudadano (M-023): al llegar la fecha fijada al recibir el mensaje,
// se dejan en blanco el correo y la huella de conexión. El contenido del mensaje se conserva (no contiene datos pedidos).
export const PURGE_SUGGESTIONS_SQL = `UPDATE suggestions SET contact_email = NULL, ip_hash = NULL WHERE purge_after < strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AND (contact_email IS NOT NULL OR ip_hash IS NOT NULL);`;
