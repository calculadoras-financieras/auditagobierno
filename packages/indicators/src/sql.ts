// Construcción segura de sentencias SQL con valores literales.
// Se usa cuando las sentencias se envían como fichero a `wrangler d1 execute` (sin parámetros enlazados).
// Toda entrada pasa por sqlValue(): texto entrecomillado y escapado, números finitos, NULL.

export type SqlValue = string | number | null | undefined;

export function sqlValue(v: SqlValue): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error(`Número no válido para SQL: ${v}`);
    return String(v);
  }
  // Los caracteres de control (salvo saltos de línea y tabuladores) no tienen cabida en estos datos.
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v)) throw new Error('Texto con caracteres de control');
  return `'${v.replaceAll("'", "''")}'`;
}

/** Identificadores de columna/tabla: solo letras, números y guion bajo. */
export function sqlIdent(name: string): string {
  if (!/^[a-z_][a-z0-9_]*$/i.test(name)) throw new Error(`Identificador SQL no válido: ${name}`);
  return name;
}

export function insertSql(table: string, row: Record<string, SqlValue>): string {
  const cols = Object.keys(row).map(sqlIdent);
  const vals = Object.values(row).map(sqlValue);
  return `INSERT INTO ${sqlIdent(table)} (${cols.join(', ')}) VALUES (${vals.join(', ')});`;
}
