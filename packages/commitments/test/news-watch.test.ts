// Noticias (0025, M-040): solo lo claro se publica sin una persona, lo publicado no se reescribe y no hay «avances» antes del Gobierno.
// Datos FICTICIOS sobre SQLite con las migraciones reales.
import { beforeEach, describe, expect, test } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Db } from '@ag/indicators';
import { draftsFromFeed, NewsDraft, saveDrafts } from '../src/index.ts';
import { NEWS_FEEDS } from '@ag/connectors';

const MIG = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'db', 'migrations');
class SqliteDb implements Db {
  readonly label = 'sqlite';
  readonly raw = new DatabaseSync(':memory:');
  constructor() {
    this.raw.exec('PRAGMA foreign_keys = ON;');
    for (const f of readdirSync(MIG).filter((x) => x.endsWith('.sql')).sort()) this.raw.exec(readFileSync(join(MIG, f), 'utf8'));
  }
  async query<T>(sql: string) { return this.raw.prepare(sql).all() as T[]; }
  async exec(st: string[]) { for (const s of st) this.raw.exec(s); }
}
const draft = (o: Partial<NewsDraft> = {}): NewsDraft => NewsDraft.parse({ seccion: 'gobierno', fecha: '2026-12-23', titular: 'Titular de prueba', medio: 'Medio', url: 'https://medio.invalid/1', tipo_fuente: 'prensa', ...o });
const PUBLISH = `UPDATE news_items SET status='publicada', approved_by='u-ed', approved_at='2026-12-23T10:00:00Z'`;

describe('noticias', () => {
  let db: SqliteDb;
  beforeEach(() => {
    db = new SqliteDb();
    db.raw.exec(`INSERT INTO users (id, email, name, role, active) VALUES ('u-ed','e@x.invalid','E','editor',1), ('u-lec','l@x.invalid','L','revisor',1)`);
  });

  test('entra pendiente, no es pública y no se repite', async () => {
    expect(await saveDrafts(db, [draft(), draft()], 'regla')).toEqual({ added: 1, published: 0, pending: 1 });
    expect(await saveDrafts(db, [draft()], 'regla')).toEqual({ added: 0, published: 0, pending: 1 });
    expect(await db.query('SELECT * FROM v_public_news')).toHaveLength(0);
  });
  test('no se puede insertar ya publicada, ni publicar sin una persona con permiso', async () => {
    expect(() => db.raw.exec(`INSERT INTO news_items (id, section, news_date, headline, source_name, source_url, source_kind, detected_by, status, approved_by, approved_at) VALUES ('x','gobierno','2026-12-23','Titular largo','M1','https://m.invalid/2','prensa','regla','publicada','u-ed','2026')`)).toThrow(/pendiente/);
    await saveDrafts(db, [draft()], 'regla');
    expect(() => db.raw.exec(PUBLISH.replace('u-ed', 'u-lec'))).toThrow(/editor/);
    expect(() => db.raw.exec(`UPDATE news_items SET status='publicada'`)).toThrow();
    db.raw.exec(PUBLISH);
    expect(await db.query('SELECT * FROM v_public_news')).toHaveLength(1);
  });
  test('publicada: no se reescribe ni se borra; solo se retira', async () => {
    await saveDrafts(db, [draft()], 'asistente');
    db.raw.exec(PUBLISH);
    expect(() => db.raw.exec(`UPDATE news_items SET headline='Otro titular distinto'`)).toThrow();
    expect(() => db.raw.exec(`UPDATE news_items SET source_url='https://otro.invalid/'`)).toThrow();
    expect(() => db.raw.exec('DELETE FROM news_items')).toThrow(/no se borran/);
    db.raw.exec(`UPDATE news_items SET status='retirada', decision_note='error'`);
    expect(await db.query('SELECT * FROM v_public_news')).toHaveLength(0);
    expect(() => db.raw.exec(PUBLISH)).toThrow();
  });
  test('un avance exige el código de la promesa; el fichero preparado es válido', () => {
    expect(NewsDraft.safeParse({ ...draft(), seccion: 'promesa' }).success).toBe(false);
    expect(NewsDraft.safeParse({ ...draft(), url: 'http://x.invalid' }).success).toBe(false);
    const DIR = join(MIG, '..', '..', '..', 'data', 'noticias');
    for (const f of readdirSync(DIR)) for (const n of JSON.parse(readFileSync(join(DIR, f), 'utf8'))) expect(NewsDraft.safeParse(n).success, f).toBe(true);
  });
  test('lo oficial y sin valoraciones se publica solo; la prensa y la opinión esperan', async () => {
    const oficial = (n: number, titular: string, medio = 'La Moncloa') => draft({ tipo_fuente: 'oficial', medio, titular, url: `https://medio.invalid/o${n}` });
    const list = [
      oficial(1, 'El Consejo de Ministros aprueba el real decreto de prueba'),
      oficial(2, 'La ministra destaca la reforma del plan de prueba'),
      oficial(3, 'Real Decreto por el que se nombra Ministra de «Prueba»', 'BOE'),
      draft({ titular: 'Fulana, nombrada ministra de Sanidad' }),
    ];
    expect(await saveDrafts(db, list, 'regla')).toEqual({ added: 4, published: 2, pending: 2 });
    expect(await saveDrafts(db, list, 'regla')).toEqual({ added: 0, published: 0, pending: 2 });
    expect(await db.query(`SELECT 1 FROM audit_log WHERE actor = 'u-automatico'`)).toHaveLength(2);
  });
  test('del canal solo pasa lo reciente y relevante', () => {
    const e = (title: string, date: string) => ({ title, date, description: '', url: 'https://www.europapress.es/x' });
    const out = draftsFromFeed(NEWS_FEEDS[1]!, [e('Fulana, nombrada ministra de Sanidad', '2026-12-23'), e('Fulana, nombrada ministra de Sanidad', '2026-12-01'), e('A critica a B por la ley', '2026-12-23')], '2026-12-20');
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ seccion: 'gobierno', medio: 'Europa Press', tipo_fuente: 'prensa' });
  });
});
