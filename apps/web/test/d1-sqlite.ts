// Adaptador mínimo con la misma forma que D1Database, sobre SQLite en memoria con las migraciones reales.
// Permite probar las consultas SQL de la web sin Cloudflare.
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'packages', 'db', 'migrations');

class Stmt {
  constructor(private readonly db: DatabaseSync, readonly sql: string, private readonly args: SQLInputValue[] = []) {}
  bind(...args: unknown[]) { return new Stmt(this.db, this.sql, args as SQLInputValue[]); }
  async all<T>() { return { results: this.db.prepare(this.sql).all(...this.args) as T[], success: true }; }
  async first<T>() { return (this.db.prepare(this.sql).get(...this.args) as T | undefined) ?? null; }
  async run() { this.db.prepare(this.sql).run(...this.args); return { success: true }; }
}

export class FakeD1 {
  readonly raw = new DatabaseSync(':memory:');
  constructor() {
    this.raw.exec('PRAGMA foreign_keys = ON;');
    for (const f of readdirSync(MIGRATIONS).filter((x) => x.endsWith('.sql')).sort()) this.raw.exec(readFileSync(join(MIGRATIONS, f), 'utf8'));
  }
  prepare(sql: string) { return new Stmt(this.raw, sql); }
  /** Igual que D1: el lote es una transacción (todo o nada). */
  async batch(stmts: Stmt[]) {
    this.raw.exec('BEGIN');
    try {
      const out = [];
      for (const s of stmts) out.push(await s.all());
      this.raw.exec('COMMIT');
      return out;
    } catch (e) {
      this.raw.exec('ROLLBACK');
      throw e;
    }
  }
  asD1() { return this as unknown as D1Database; }
}
