// Pruebas del buzón ciudadano (Fase 15). Datos FICTICIOS, solo aquí.
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { FakeD1 } from './d1-sqlite.ts';
import { connectionHash, MAX_PER_DAY, PURGE_SQL, saveSuggestion, sentToday, validateSuggestion, verifyTurnstile } from '../src/lib/suggestions.ts';
import { performAction } from '../src/lib/admin-actions.ts';
import type { AdminUser } from '../src/lib/admin-auth.ts';

const form = (o: Record<string, string>) => (k: string) => o[k] ?? '';
const ok = { tipo: 'nueva_promesa', texto: 'El partido ficticio prometió algo en una entrevista ficticia.' };

describe('validación del formulario', () => {
  test('datos mínimos: tipo y explicación de al menos 20 caracteres', () => {
    expect(validateSuggestion(form(ok))).toEqual({ ok: true, data: { kind: 'nueva_promesa', body: ok.texto, sourceUrl: null, email: null } });
    expect(validateSuggestion(form({ ...ok, texto: 'corto' }))).toMatchObject({ ok: false });
    expect(validateSuggestion(form({ ...ok, tipo: 'inventado' }))).toMatchObject({ ok: false });
  });
  test('la fuente debe ser un enlace web; el correo es opcional pero exige aceptar su uso', () => {
    expect(validateSuggestion(form({ ...ok, fuente: 'javascript:alert(1)' }))).toMatchObject({ ok: false });
    expect(validateSuggestion(form({ ...ok, fuente: 'https://example.invalid/doc' }))).toMatchObject({ ok: true, data: { sourceUrl: 'https://example.invalid/doc' } });
    expect(validateSuggestion(form({ ...ok, correo: 'Persona@Test.invalid' }))).toMatchObject({ ok: false });
    expect(validateSuggestion(form({ ...ok, correo: 'Persona@Test.invalid', acepto: 'si' }))).toMatchObject({ ok: true, data: { email: 'persona@test.invalid' } });
    expect(validateSuggestion(form({ ...ok, correo: 'no-es-correo', acepto: 'si' }))).toMatchObject({ ok: false });
  });
  test('el campo trampa rellenado delata un programa automático', () => {
    expect(validateSuggestion(form({ ...ok, web: 'http://spam.invalid' }))).toMatchObject({ ok: false });
  });
});

describe('antispam', () => {
  test('huella de conexión: no contiene la IP, cambia cada día y depende del secreto', async () => {
    const a = await connectionHash('203.0.113.7', 'secreto', '2026-12-01');
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toContain('203');
    expect(await connectionHash('203.0.113.7', 'secreto', '2026-12-02')).not.toBe(a);
    expect(await connectionHash('203.0.113.7', 'otro', '2026-12-01')).not.toBe(a);
  });
  test('Turnstile: solo vale una respuesta correcta de Cloudflare', async () => {
    const yes = vi.fn(async () => new Response(JSON.stringify({ success: true })));
    const no = vi.fn(async () => new Response(JSON.stringify({ success: false })));
    expect(await verifyTurnstile('tok', 'sec', '203.0.113.7', yes as unknown as typeof fetch)).toBe(true);
    expect(await verifyTurnstile('tok', 'sec', null, no as unknown as typeof fetch)).toBe(false);
    expect(await verifyTurnstile('', 'sec', null, yes as unknown as typeof fetch)).toBe(false);
    const other = vi.fn(async () => new Response(JSON.stringify({ success: true, hostname: 'otra-web.example' })));
    const same = vi.fn(async () => new Response(JSON.stringify({ success: true, hostname: 'auditagobierno.example' })));
    expect(await verifyTurnstile('tok', 'sec', null, other as unknown as typeof fetch, 'auditagobierno.example')).toBe(false);
    expect(await verifyTurnstile('tok', 'sec', null, same as unknown as typeof fetch, 'auditagobierno.example')).toBe(true);
  });
});

describe('guardar, limitar, moderar y borrar', () => {
  const d1 = new FakeD1();
  const db = d1.asD1();
  const rev: AdminUser = { id: 'u-rev', email: 'rev@test.invalid', name: 'Revisor', role: 'revisor' };
  let id = '';
  beforeAll(async () => {
    d1.raw.exec(`INSERT INTO users (id, email, name, role) VALUES ('u-rev', 'rev@test.invalid', 'Revisor', 'revisor')`);
    id = await saveSuggestion(db, { kind: 'correccion', body: 'Un dato ficticio está mal en la ficha ficticia.', sourceUrl: null, email: 'persona@test.invalid' }, 'h1');
  });
  test('se guarda «nueva» con plazo de borrado a 180 días', () => {
    const r = d1.raw.prepare(`SELECT status, julianday(purge_after) - julianday(created_at) AS dias FROM suggestions WHERE id = ?`).get(id) as { status: string; dias: number };
    expect(r.status).toBe('nueva');
    expect(Math.round(r.dias)).toBe(180);
  });
  test('límite de envíos por conexión y día', async () => {
    for (let i = 1; i < MAX_PER_DAY; i++) await saveSuggestion(db, { kind: 'otro', body: `Mensaje ficticio número ${i} del buzón`, sourceUrl: null, email: null }, 'h1');
    expect(await sentToday(db, 'h1')).toBe(MAX_PER_DAY);
    expect(await sentToday(db, 'h2')).toBe(0);
  });
  test('moderar exige motivo para spam; borrar el correo; todo al historial', async () => {
    expect(await performAction(db, rev, { accion: 'moderar_sugerencia', objetivo: id, nota: '', extra: { estado: 'spam' } })).toMatchObject({ ok: false });
    expect((await performAction(db, rev, { accion: 'moderar_sugerencia', objetivo: id, nota: '', extra: { estado: 'en_revision' } })).ok).toBe(true);
    expect((await performAction(db, rev, { accion: 'borrar_datos_sugerencia', objetivo: id, nota: '', extra: {} })).ok).toBe(true);
    expect(d1.raw.prepare(`SELECT contact_email AS e, ip_hash AS h, status FROM suggestions WHERE id = ?`).get(id)).toEqual({ e: null, h: null, status: 'en_revision' });
    expect((d1.raw.prepare(`SELECT action FROM audit_log WHERE entity = 'suggestions' ORDER BY id`).all() as { action: string }[]).map((r) => r.action)).toEqual(['sugerencia_en_revision', 'borrar_datos_sugerencia']);
  });
  test('el borrado programado solo afecta a los plazos vencidos', async () => {
    const old = await saveSuggestion(db, { kind: 'otro', body: 'Mensaje ficticio antiguo del buzón ciudadano', sourceUrl: null, email: 'vieja@test.invalid' }, 'h3');
    d1.raw.exec(`DROP TRIGGER trg_suggestions_purge_fixed`); // solo en esta prueba: adelantar la fecha para simular el paso del tiempo
    d1.raw.exec(`UPDATE suggestions SET purge_after = '2000-01-01' WHERE id = '${old}'`);
    d1.raw.exec(PURGE_SQL);
    const rows = d1.raw.prepare(`SELECT id, contact_email AS e FROM suggestions WHERE contact_email IS NOT NULL OR id = ?`).all(old) as { id: string; e: string | null }[];
    expect(rows.find((r) => r.id === old)?.e).toBeNull();
  });
});
