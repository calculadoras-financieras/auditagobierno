// Pruebas del panel: verificación del token de Cloudflare Access, autorización por usuario y rol, y acciones
// (con la base de datos real en SQLite). Los usuarios y compromisos de estas pruebas son FICTICIOS.
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { FakeD1 } from './d1-sqlite.ts';
import { _resetAccessCache, verifyAccessJwt } from '../src/lib/access.ts';
import { authenticate, sameOrigin, type AdminUser } from '../src/lib/admin-auth.ts';
import { performAction } from '../src/lib/admin-actions.ts';

const TEAM = 'https://equipo-prueba.cloudflareaccess.com';
const AUD = 'aud-de-prueba';
let keys: CryptoKeyPair;
let jwk: JsonWebKey;

const b64url = (b: Uint8Array | string) =>
  Buffer.from(typeof b === 'string' ? b : b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function sign(payload: Record<string, unknown>, kid = 'k1', key = keys.privateKey) {
  const h = b64url(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' }));
  const p = b64url(JSON.stringify(payload));
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${h}.${p}`)));
  return `${h}.${p}.${b64url(sig)}`;
}
const certsFetch = (async () => new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] }))) as unknown as typeof fetch;
const NOW = Date.UTC(2026, 11, 1, 12, 0, 0);
const valid = (over: Record<string, unknown> = {}) => ({ aud: [AUD], iss: TEAM, email: 'Editora@Test.invalid', sub: 'x', exp: NOW / 1000 + 3600, iat: NOW / 1000, ...over });

beforeAll(async () => {
  keys = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  jwk = await crypto.subtle.exportKey('jwk', keys.publicKey);
});
beforeEach(() => _resetAccessCache());

describe('Token de Cloudflare Access', () => {
  const cfg = { teamDomain: TEAM, aud: AUD };
  test('un token válido devuelve el correo (en minúsculas)', async () => {
    expect(await verifyAccessJwt(await sign(valid()), cfg, { fetchImpl: certsFetch, now: NOW })).toMatchObject({ email: 'editora@test.invalid' });
  });
  test('se rechazan: otra audiencia, otro emisor, caducado, firma manipulada y clave desconocida', async () => {
    const o = { fetchImpl: certsFetch, now: NOW };
    await expect(verifyAccessJwt(await sign(valid({ aud: ['otra'] })), cfg, o)).rejects.toThrow(/Audiencia/);
    await expect(verifyAccessJwt(await sign(valid({ iss: 'https://otro.cloudflareaccess.com' })), cfg, o)).rejects.toThrow(/Emisor/);
    await expect(verifyAccessJwt(await sign(valid({ exp: NOW / 1000 - 10 })), cfg, o)).rejects.toThrow(/caducado/);
    const t = await sign(valid());
    const [h, , s] = t.split('.');
    const forged = `${h}.${b64url(JSON.stringify(valid({ email: 'intruso@test.invalid' })))}.${s}`;
    await expect(verifyAccessJwt(forged, cfg, o)).rejects.toThrow(/Firma/);
    await expect(verifyAccessJwt(await sign(valid(), 'otra-clave'), cfg, o)).rejects.toThrow(/desconocida/);
    await expect(verifyAccessJwt('no.es.un-token', cfg, o)).rejects.toThrow();
  });
});

describe('Autorización del panel', () => {
  const d1 = new FakeD1();
  const db = d1.asD1();
  beforeAll(() => {
    d1.raw.exec(`INSERT INTO users (id, email, name, role) VALUES ('u-ed', 'editora@test.invalid', 'Editora', 'editor'), ('u-rev', 'revisor@test.invalid', 'Revisor', 'revisor')`);
    d1.raw.exec(`INSERT INTO users (id, email, name, role, active) VALUES ('u-baja', 'baja@test.invalid', 'Baja', 'editor', 0)`);
  });
  const env = { CF_ACCESS_TEAM_DOMAIN: TEAM, CF_ACCESS_AUD: AUD };
  const req = (headers: Record<string, string> = {}, url = 'https://auditagobierno-staging.ag-web.workers.dev/admin') => new Request(url, { headers });

  test('sin configurar Access, el panel no se abre (ni siquiera con un token)', async () => {
    const r = await authenticate(req({ 'cf-access-jwt-assertion': await sign(valid()) }), db, {}, { isDev: false });
    expect(r).toMatchObject({ ok: false, status: 503 });
  });
  test('sin token: 401; con token de un correo no dado de alta o inactivo: 403', async () => {
    expect(await authenticate(req(), db, env, { isDev: false })).toMatchObject({ ok: false, status: 401 });
    const o = { isDev: false, fetchImpl: certsFetch, now: NOW };
    expect(await authenticate(req({ 'cf-access-jwt-assertion': await sign(valid({ email: 'otro@test.invalid' })) }), db, env, o)).toMatchObject({ ok: false, status: 403 });
    expect(await authenticate(req({ 'cf-access-jwt-assertion': await sign(valid({ email: 'baja@test.invalid' })) }), db, env, o)).toMatchObject({ ok: false, status: 403 });
  });
  test('con token válido de un usuario activo: entra con su rol', async () => {
    const r = await authenticate(req({ 'cf-access-jwt-assertion': await sign(valid()) }), db, env, { isDev: false, fetchImpl: certsFetch, now: NOW });
    expect(r).toMatchObject({ ok: true, user: { id: 'u-ed', role: 'editor' } });
  });
  test('el atajo de desarrollo solo funciona en local y en modo desarrollo', async () => {
    const devEnv = { ADMIN_DEV_EMAIL: 'editora@test.invalid' };
    expect(await authenticate(req({}, 'http://localhost:4321/admin'), db, devEnv, { isDev: true })).toMatchObject({ ok: true });
    expect(await authenticate(req({}, 'http://localhost:4321/admin'), db, devEnv, { isDev: false })).toMatchObject({ ok: false, status: 503 });
    expect(await authenticate(req({}, 'https://auditagobierno-staging.ag-web.workers.dev/admin'), db, devEnv, { isDev: true })).toMatchObject({ ok: false, status: 503 });
  });
  test('los formularios solo se aceptan desde la propia web', () => {
    const u = 'https://web.example/admin/accion';
    expect(sameOrigin(new Request(u, { method: 'POST', headers: { origin: 'https://web.example' } }))).toBe(true);
    expect(sameOrigin(new Request(u, { method: 'POST', headers: { origin: 'https://atacante.example' } }))).toBe(false);
    expect(sameOrigin(new Request(u, { method: 'POST' }))).toBe(false);
    expect(sameOrigin(new Request(u, { method: 'POST', headers: { referer: 'https://web.example/admin/tareas' } }))).toBe(true);
    expect(sameOrigin(new Request(u, { method: 'POST', headers: { referer: 'no es una dirección' } }))).toBe(false);
  });
});

describe('Acciones del panel', () => {
  let d1: FakeD1;
  let db: D1Database;
  const editor: AdminUser = { id: 'u-ed', email: 'editora@test.invalid', name: 'Editora', role: 'editor' };
  const revisor: AdminUser = { id: 'u-rev', email: 'revisor@test.invalid', name: 'Revisor', role: 'revisor' };
  const admin: AdminUser = { id: 'u-adm', email: 'admin@test.invalid', name: 'Admin', role: 'admin' };
  const act = (u: AdminUser, accion: string, objetivo: string, nota = '', extra: Record<string, string> = {}) => performAction(db, u, { accion, objetivo, nota, extra });

  beforeEach(() => {
    d1 = new FakeD1();
    db = d1.asD1();
    const x = (s: string) => d1.raw.exec(s);
    x(`INSERT INTO users (id, email, name, role) VALUES ('u-ed', 'editora@test.invalid', 'Editora', 'editor'), ('u-rev', 'revisor@test.invalid', 'Revisor', 'revisor'), ('u-adm', 'admin@test.invalid', 'Admin', 'admin')`);
    x(`INSERT INTO evidences (id, kind, original_url, accessed_at, sha256, created_by) VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', '2026-11-30', '${'e'.repeat(64)}', 'system')`);
    x(`INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status) VALUES ('pp-viv-9001', 'PP-VIV-9001', 'individual', 'Compromiso ficticio', 'vivienda', 'legislativo', 'system', 'en_revision')`);
    x(`INSERT INTO commitment_parties (commitment_id, party_id) VALUES ('pp-viv-9001', 'pp')`);
    x(`INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, page_number, extracted_by, verification_status, created_by) VALUES ('s', 'pp-viv-9001', 'pp', 'Cita ficticia', 'promesa_explicita', 'ev', 3, 'ia', 'verificado', 'system')`);
    x(`INSERT INTO methodologies (id, commitment_id, version, commitment_type, description_plain, created_by) VALUES ('pp-viv-9001--m1', 'pp-viv-9001', 1, 'legislativo', 'Metodología ficticia', 'system')`);
  });

  test('un revisor no puede aprobar ni publicar', async () => {
    expect(await act(revisor, 'aprobar_y_publicar_compromiso', 'PP-VIV-9001')).toMatchObject({ ok: false, message: expect.stringContaining('revisor') });
    expect(await act(revisor, 'aprobar_metodologia', 'PP-VIV-9001')).toMatchObject({ ok: false });
  });

  test('un editor aprueba y publica; queda auditado con su usuario; aparece en la web pública', async () => {
    expect(await act(editor, 'aprobar_y_publicar_compromiso', 'PP-VIV-9001', 'Revisado')).toMatchObject({ ok: true, message: expect.stringContaining('en_revision → publicado') });
    expect(d1.raw.prepare(`SELECT COUNT(*) AS n FROM v_public_commitments`).get()).toEqual({ n: 1 });
    const log = d1.raw.prepare(`SELECT actor, action FROM audit_log WHERE entity = 'commitments' ORDER BY id`).all();
    expect(log).toEqual([{ actor: 'u-ed', action: 'aprobar' }, { actor: 'u-ed', action: 'publicar' }]);
  });

  test('aprobar la metodología pendiente', async () => {
    expect(await act(editor, 'aprobar_metodologia', 'PP-VIV-9001')).toMatchObject({ ok: true });
    expect(await act(editor, 'aprobar_metodologia', 'PP-VIV-9001')).toMatchObject({ ok: false, message: expect.stringContaining('No hay ninguna') });
  });

  test('rechazar y archivar exigen motivo', async () => {
    expect(await act(editor, 'rechazar_compromiso', 'PP-VIV-9001', '')).toMatchObject({ ok: false });
    expect(await act(editor, 'archivar_compromiso', 'PP-VIV-9001', 'no')).toMatchObject({ ok: false });
    expect(await act(editor, 'archivar_compromiso', 'PP-VIV-9001', 'Duplicado de otro compromiso')).toMatchObject({ ok: true });
    expect(d1.raw.prepare(`SELECT workflow_status, archive_reason FROM commitments`).get()).toEqual({ workflow_status: 'archivado', archive_reason: 'Duplicado de otro compromiso' });
  });

  test('si la base de datos lo impide, se muestra su motivo y no queda nada a medias', async () => {
    d1.raw.exec(`UPDATE statements SET verification_status = 'pendiente_fuente_primaria'`);
    const r = await act(editor, 'aprobar_y_publicar_compromiso', 'PP-VIV-9001');
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining('declaración propia') });
    expect(d1.raw.prepare(`SELECT workflow_status FROM commitments`).get()).toEqual({ workflow_status: 'en_revision' });
    expect(d1.raw.prepare(`SELECT COUNT(*) AS n FROM audit_log`).get()).toEqual({ n: 0 });
  });

  test('alertas: el revisor puede revisarlas; descartar exige motivo', async () => {
    d1.raw.exec(`INSERT INTO boe_alerts (id, rule, boe_id, title) VALUES ('a1', 'nombramiento_ministro', 'BOE-A-2027-1', 'Real Decreto ficticio')`);
    expect(await act(revisor, 'descartar_alerta', 'a1', '')).toMatchObject({ ok: false });
    expect(await act(revisor, 'revisar_alerta', 'a1', 'Composición del Gobierno registrada')).toMatchObject({ ok: true });
    expect(d1.raw.prepare(`SELECT status, reviewed_by FROM boe_alerts`).get()).toEqual({ status: 'revisada', reviewed_by: 'u-rev' });
  });

  test('solo un administrador da de alta usuarios, con datos válidos', async () => {
    expect(await act(editor, 'alta_usuario', 'nuevo', '', { email: 'a@test.invalid', nombre: 'Ana', rol: 'revisor' })).toMatchObject({ ok: false });
    expect(await act(admin, 'alta_usuario', 'nuevo', '', { email: 'no-es-correo', nombre: 'Ana', rol: 'revisor' })).toMatchObject({ ok: false });
    expect(await act(admin, 'alta_usuario', 'nuevo', '', { email: 'Ana@Test.invalid', nombre: 'Ana', rol: 'superusuario' })).toMatchObject({ ok: false });
    expect(await act(admin, 'alta_usuario', 'nuevo', '', { email: 'Ana@Test.invalid', nombre: 'Ana', rol: 'revisor' })).toMatchObject({ ok: true });
    expect(d1.raw.prepare(`SELECT email, role FROM users WHERE name = 'Ana'`).get()).toEqual({ email: 'ana@test.invalid', role: 'revisor' });
  });

  test('acción desconocida', async () => {
    expect(await act(admin, 'borrar_todo', 'x')).toEqual({ ok: false, message: 'Acción desconocida.' });
  });

  test('«Mi criterio»: cualquier usuario activo lo guarda o lo borra; no revisa nada', async () => {
    d1.raw.exec(`INSERT INTO candidates (id, proposed_kind, quote_text, party_id, category_id, extracted_by, evidence_id, page_number, measure, confidence)
                 VALUES ('cand-pp-00000000000000aa', 'promesa_explicita', 'Frase ficticia.', 'pp', 'vivienda', 'regla', 'ev', 3, '1', 0.5)`);
    expect(await act(revisor, 'criterio_candidato', 'cand-pp-00000000000000aa', 'Es abstracta; la medida concreta es otra')).toMatchObject({ ok: true });
    expect(d1.raw.prepare(`SELECT status, owner_note, owner_note_by FROM candidates WHERE id = 'cand-pp-00000000000000aa'`).get())
      .toEqual({ status: 'pendiente', owner_note: 'Es abstracta; la medida concreta es otra', owner_note_by: 'u-rev' });
    expect(await act(revisor, 'criterio_candidato', 'cand-pp-00000000000000aa', '')).toMatchObject({ ok: true, message: 'Criterio borrado.' });
    expect(d1.raw.prepare(`SELECT owner_note FROM candidates WHERE id = 'cand-pp-00000000000000aa'`).get()).toEqual({ owner_note: null });
    expect(await act(revisor, 'criterio_candidato', 'no-valido', 'x')).toMatchObject({ ok: false });
  });

  describe('lotes preparados (M-025)', () => {
    beforeEach(() => {
      d1.raw.exec(`INSERT INTO candidates (id, proposed_kind, quote_text, party_id, category_id, extracted_by, evidence_id, page_number, measure, confidence, triage, triage_commitment)
                   VALUES ('cand-pp-0000000000000001', 'promesa_explicita', 'Frase ficticia clara.', 'pp', 'vivienda', 'regla', 'ev', 3, '1', 0.8, 'clara', 'pp-viv-9001'),
                          ('cand-pp-0000000000000002', 'intencion_politica', 'Frase ficticia vaga.', 'pp', 'vivienda', 'regla', 'ev', 3, '1', 0.2, 'vaga', 'pp-viv-9001'),
                          ('cand-pp-0000000000000003', 'promesa_explicita', 'Frase ficticia dudosa.', 'pp', 'vivienda', 'regla', 'ev', 4, '2', 0.5, 'dudosa', NULL)`);
      d1.raw.exec(`UPDATE candidates SET triage_note = 'Plazo poco claro' WHERE id = 'cand-pp-0000000000000003'`);
    });
    const lote = (u: AdminUser, codigos: string, area = 'vivienda') => act(u, 'publicar_lote', area, '', { codigos });

    test('un revisor no puede publicar un lote', async () => {
      expect(await lote(revisor, 'PP-VIV-9001')).toMatchObject({ ok: false, message: expect.stringContaining('revisor') });
    });

    test('publica la ficha con su metodología y cierra sus frases a nombre de quien publica; la dudosa sigue pendiente', async () => {
      expect(await lote(editor, 'PP-VIV-9001')).toEqual({ ok: true, message: 'Publicada 1 de 1 ficha de Vivienda.' });
      expect(d1.raw.prepare(`SELECT workflow_status, approved_by FROM commitments WHERE id = 'pp-viv-9001'`).get()).toEqual({ workflow_status: 'publicado', approved_by: 'u-ed' });
      expect(d1.raw.prepare(`SELECT approved_by FROM methodology_approvals`).get()).toEqual({ approved_by: 'u-ed' });
      expect(d1.raw.prepare(`SELECT id, status, reviewed_by FROM candidates ORDER BY id`).all()).toEqual([
        { id: 'cand-pp-0000000000000001', status: 'aceptado', reviewed_by: 'u-ed' },
        { id: 'cand-pp-0000000000000002', status: 'duplicado', reviewed_by: 'u-ed' },
        { id: 'cand-pp-0000000000000003', status: 'pendiente', reviewed_by: null },
      ]);
    });

    test('solo publica lo que se vio en la lista y siga en revisión', async () => {
      expect(await lote(editor, 'PP-VIV-9999')).toMatchObject({ ok: false });
      expect(await lote(editor, 'PP-VIV-9001', 'pensiones')).toMatchObject({ ok: false });
      expect(await lote(editor, '')).toMatchObject({ ok: false });
      expect(d1.raw.prepare(`SELECT workflow_status FROM commitments`).get()).toEqual({ workflow_status: 'en_revision' });
    });

    test('si la base de datos impide publicar una ficha, lo dice y no deja nada a medias', async () => {
      d1.raw.exec(`UPDATE statements SET verification_status = 'pendiente_fuente_primaria'`);
      const r = await lote(editor, 'PP-VIV-9001');
      expect(r).toMatchObject({ ok: false, message: expect.stringContaining('PP-VIV-9001') });
      expect(d1.raw.prepare(`SELECT COUNT(*) AS n FROM methodology_approvals`).get()).toEqual({ n: 0 });
      expect(d1.raw.prepare(`SELECT COUNT(*) AS n FROM candidates WHERE status <> 'pendiente'`).get()).toEqual({ n: 0 });
    });
  });

  test('publicación delegada: el editor marca como revisadas solo las pendientes que vio', async () => {
    d1.raw.exec(`UPDATE statements SET approved_by = 'u-ed', approved_at = '2026-12-01'`);
    d1.raw.exec(`UPDATE evidences SET approved_by = 'u-ed', approved_at = '2026-12-01'`);
    d1.raw.exec(`UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-ed', approved_at = '2026-12-01'`);
    d1.raw.exec(`UPDATE commitments SET workflow_status = 'publicado', published_at = '2026-12-01'`);
    d1.raw.exec(`INSERT INTO commitment_reviews (commitment_id, kind, user_id, at) VALUES ('pp-viv-9001', 'publicacion_delegada', 'u-adm', '2026-12-01T10:00:00.000Z')`);
    expect(await act(revisor, 'revisar_publicacion', 'vivienda', '', { codigos: 'PP-VIV-9001' })).toMatchObject({ ok: false });
    expect(await act(editor, 'revisar_publicacion', 'vivienda', '', { codigos: 'PP-VIV-9999' })).toMatchObject({ ok: false });
    expect(await act(editor, 'revisar_publicacion', 'vivienda', 'Revisada', { codigos: 'PP-VIV-9001' })).toEqual({ ok: true, message: '1 ficha marcada como revisada.' });
    expect(d1.raw.prepare(`SELECT COUNT(*) AS n FROM v_pending_review`).get()).toEqual({ n: 0 });
    expect(await act(editor, 'revisar_publicacion', 'PP-VIV-9001', '')).toMatchObject({ ok: false, message: expect.stringContaining('ya estaban') });
  });

  test('tareas del propietario: «Hecho» solo para tareas conocidas y no para revisores; queda en el historial', async () => {
    expect((await act(revisor, 'tarea_hecha', 'interior-llegadas')).ok).toBe(false);
    expect((await act(editor, 'tarea_hecha', 'tarea-inventada')).message).toMatch(/desconocida/);
    expect((await act(admin, 'tarea_hecha', 'interior-llegadas', 'descargado')).ok).toBe(true);
    expect((d1.raw.prepare(`SELECT COUNT(*) n FROM owner_task_log WHERE task_id = 'interior-llegadas'`).get() as { n: number }).n).toBe(1);
    expect((d1.raw.prepare(`SELECT COUNT(*) n FROM audit_log WHERE action = 'tarea_hecha'`).get() as { n: number }).n).toBe(1);
  });

  test('alertas del Consejo de Ministros: se revisan con el prefijo «cm:» y quedan en el historial', async () => {
    d1.raw.exec(`INSERT INTO cm_alerts (id, rule, cm_date, ministry, item_type, title, url) VALUES ('a1', 'iniciativa_legislativa', '2031-01-14', 'Vivienda', 'anteproyecto_ley', 'Anteproyecto ficticio', 'https://www.lamoncloa.gob.es/x')`);
    expect((await act(editor, 'descartar_alerta', 'cm:a1', 'no')).ok).toBe(false);
    expect((await act(editor, 'revisar_alerta', 'cm:a1', 'Corresponde a PP-VIV-9001')).ok).toBe(true);
    expect((d1.raw.prepare(`SELECT status, review_note FROM cm_alerts WHERE id = 'a1'`).get() as { status: string }).status).toBe('revisada');
  });

  describe('evaluaciones (0022)', () => {
    beforeEach(() => {
      const x = (q: string) => d1.raw.exec(q);
      x(`UPDATE evidences SET approved_by = 'u-ed', approved_at = '2030-01-01' WHERE id = 'ev'`);
      x(`UPDATE statements SET approved_by = 'u-ed', approved_at = '2030-01-01' WHERE id = 's'`);
      x(`UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-ed', approved_at = '2030-01-01' WHERE id = 'pp-viv-9001'`);
      x(`UPDATE commitments SET workflow_status = 'publicado', published_at = '2030-01-01' WHERE id = 'pp-viv-9001'`);
      x(`INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('pp-viv-9001--m1', 'u-ed')`);
      x(`INSERT INTO legislatures (id, number) VALUES ('L-PRUEBA', 99)`);
      x(`UPDATE settings SET value = 'L-PRUEBA' WHERE key = 'legislatura_referencia'`);
      x(`INSERT INTO legislature_events (id, legislature_id, kind, event_date, status, description, source_title, source_url, approved_by, approved_at) VALUES ('t', 'L-PRUEBA', 'toma_posesion', '2020-01-01', 'ocurrido', 'Toma ficticia de prueba', 'Fuente ficticia de prueba', 'https://example.invalid/boe', 'u-ed', '2020-01-01')`);
      x(`INSERT INTO evidences (id, kind, original_url, accessed_at, created_by) VALUES ('boe-f', 'norma_juridica', 'https://example.invalid/boe-f', '2030-01-02', 'asistente')`);
      x(`INSERT INTO evaluations (id, commitment_id, methodology_id, status, justification, evaluated_by) VALUES ('ev-1', 'pp-viv-9001', 'pp-viv-9001--m1', 'en_ejecucion', 'Justificación ficticia de prueba', 'asistente')`);
      x(`INSERT INTO evaluation_evidences (evaluation_id, evidence_id) VALUES ('ev-1', 'boe-f')`);
      x(`INSERT INTO evaluations (id, commitment_id, methodology_id, status, justification, evaluated_by) VALUES ('ev-2', 'pp-viv-9001', 'pp-viv-9001--m1', 'cumplido', 'Otra justificación ficticia', 'asistente')`);
    });
    test('aprobar: aprueba sus pruebas y cambia el estado del compromiso; un revisor no puede', async () => {
      expect((await act(revisor, 'aprobar_evaluacion', 'ev-1')).ok).toBe(false);
      const r = await act(admin, 'aprobar_evaluacion', 'ev-1');
      expect(r.ok).toBe(true);
      expect((d1.raw.prepare(`SELECT evaluation_status FROM commitments WHERE id = 'pp-viv-9001'`).get() as { evaluation_status: string }).evaluation_status).toBe('en_ejecucion');
      expect((d1.raw.prepare(`SELECT approved_by FROM evidences WHERE id = 'boe-f'`).get() as { approved_by: string }).approved_by).toBe('u-adm');
      expect((await act(admin, 'aprobar_evaluacion', 'ev-1')).message).toMatch(/ya está decidida/);
    });
    test('un estado afirmativo sin prueba no se aprueba; rechazar exige motivo', async () => {
      expect((await act(admin, 'aprobar_evaluacion', 'ev-2')).message).toMatch(/prueba oficial/);
      expect((await act(admin, 'rechazar_evaluacion', 'ev-2', 'no')).ok).toBe(false);
      expect((await act(admin, 'rechazar_evaluacion', 'ev-2', 'Falta la prueba oficial')).ok).toBe(true);
      expect((d1.raw.prepare(`SELECT COUNT(*) n FROM v_pending_evaluations`).get() as { n: number }).n).toBe(1);
    });
  });

  describe('hitos de la legislatura (M-031)', () => {
    const base = { tipo: 'toma_posesion', fecha: '2026-01-15', estado: 'ocurrido', descripcion: 'Toma de posesión ficticia de prueba', fuente_titulo: 'Documento ficticio de prueba', fuente_url: 'https://www.boe.es/ficticio', fuente_ref: 'BOE-A-2026-1' };
    beforeEach(() => {
      d1.raw.exec(`INSERT INTO legislatures (id, number) VALUES ('XCIX', 99)`);
      d1.raw.exec(`UPDATE settings SET value = 'XCIX' WHERE key = 'legislatura_referencia'`);
    });
    test('solo un administrador; la toma de posesión exige el BOE; validaciones', async () => {
      expect((await act(editor, 'anotar_hito', 'XCIX', '', base)).ok).toBe(false);
      expect((await act(admin, 'anotar_hito', 'XCIX', '', { ...base, fuente_url: 'https://example.invalid/x' })).message).toMatch(/BOE/);
      expect((await act(admin, 'anotar_hito', 'XCIX', '', { ...base, fecha: '2099-01-01' })).message).toMatch(/fecha futura/);
      expect((await act(admin, 'anotar_hito', 'XCIX', '', { ...base, tipo: 'otro' })).ok).toBe(false);
      expect((await act(admin, 'anotar_hito', 'XCIX', '', { ...base, fuente_ref: 'X-1' })).ok).toBe(false);
    });
    test('anotar de nuevo sustituye al anterior sin borrarlo y queda en el historial', async () => {
      const a = await act(admin, 'anotar_hito', 'XCIX', '', base);
      expect(a.ok).toBe(true);
      const b = await act(admin, 'anotar_hito', 'XCIX', 'corrige la fecha', { ...base, fecha: '2026-01-16' });
      expect(b.message).toMatch(/sustituye/);
      const all = d1.raw.prepare(`SELECT event_date, revision_of FROM legislature_events ORDER BY created_at, rowid`).all() as { event_date: string; revision_of: string | null }[];
      expect(all.length).toBe(2);
      const cur = d1.raw.prepare(`SELECT event_date FROM v_public_legislature_events`).all() as { event_date: string }[];
      expect(cur.map((r) => r.event_date)).toEqual(['2026-01-16']);
      expect((d1.raw.prepare(`SELECT COUNT(*) n FROM audit_log WHERE action = 'anotar_hito'`).get() as { n: number }).n).toBe(2);
    });
  });

  describe('correcciones públicas', () => {
    const SID = 'pp-viv-9001--d1';
    beforeEach(async () => {
      d1.raw.exec(`DELETE FROM statements`);
      d1.raw.exec(`INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, page_number, extracted_by, verification_status, created_by) VALUES ('${SID}', 'pp-viv-9001', 'pp', 'Cita ficticia', 'promesa_explicita', 'ev', 42, 'humano', 'verificado', 'system')`);
      await act(editor, 'aprobar_metodologia', 'PP-VIV-9001');
      expect(await act(editor, 'aprobar_y_publicar_compromiso', 'PP-VIV-9001', 'Revisado')).toMatchObject({ ok: true });
    });
    const corregir = (u: AdminUser, objetivo: string, campo: string, valor: string, nota = 'La cita continúa en la página 43') =>
      act(u, 'corregir_dato', objetivo, nota, { campo, valor });

    test('un revisor no puede corregir', async () => {
      expect(await corregir(revisor, SID, 'pagina_fin', '43')).toMatchObject({ ok: false, message: expect.stringContaining('revisor') });
    });

    test('corrige la página final de una cita: corrección pública, cambio y registro en una sola operación', async () => {
      expect(await corregir(editor, SID, 'pagina_fin', '43')).toMatchObject({ ok: true, message: expect.stringContaining('páginas 42–43') });
      expect(d1.raw.prepare(`SELECT page_end FROM statements`).get()).toEqual({ page_end: 43 });
      expect(d1.raw.prepare(`SELECT k.entity, k.what_was, k.what_is, k.reason, k.approved_by, v.public_code FROM corrections k JOIN v_public_corrections v ON v.id = k.id`).get()).toEqual({
        entity: 'statements', what_was: 'Cita de PP: página 42', what_is: 'Cita de PP: páginas 42–43', reason: 'La cita continúa en la página 43', approved_by: 'u-ed', public_code: 'PP-VIV-9001',
      });
      expect(d1.raw.prepare(`SELECT actor, action FROM audit_log WHERE entity = 'statements'`).get()).toEqual({ actor: 'u-ed', action: 'corregir' });
    });

    test('corrige un texto del compromiso publicado', async () => {
      expect(await corregir(editor, 'PP-VIV-9001', 'plazo', 'En la legislatura', 'El programa fija el plazo de la legislatura')).toMatchObject({ ok: true });
      expect(d1.raw.prepare(`SELECT deadline_text, updated_by FROM commitments`).get()).toEqual({ deadline_text: 'En la legislatura', updated_by: 'u-ed' });
      expect(d1.raw.prepare(`SELECT what_was, what_is FROM corrections`).get()).toEqual({ what_was: 'Plazo: (vacío)', what_is: 'Plazo: En la legislatura' });
    });

    test('rechaza correcciones inválidas sin dejar nada escrito', async () => {
      expect(await corregir(editor, SID, 'pagina_fin', '41')).toMatchObject({ ok: false, message: expect.stringContaining('posterior') });
      expect(await corregir(editor, SID, 'pagina_fin', 'cuarenta')).toMatchObject({ ok: false });
      expect(await corregir(editor, SID, 'pagina', '42')).toMatchObject({ ok: false, message: expect.stringContaining('igual') });
      expect(await corregir(editor, SID, 'pagina_fin', '43', 'corto')).toMatchObject({ ok: false, message: expect.stringContaining('motivo') });
      expect(await corregir(editor, SID, 'tipo', 'otro')).toMatchObject({ ok: false });
      expect(await corregir(editor, 'PP-VIV-9001', 'texto', '')).toMatchObject({ ok: false });
      expect(await corregir(editor, "x'; DROP TABLE corrections; --", 'pagina', '1')).toMatchObject({ ok: false });
      expect(d1.raw.prepare(`SELECT COUNT(*) AS n FROM corrections`).get()).toEqual({ n: 0 });
    });

    test('lo no publicado no se corrige desde aquí', async () => {
      d1.raw.exec(`INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status) VALUES ('pp-viv-9002', 'PP-VIV-9002', 'individual', 'Otro', 'vivienda', 'legislativo', 'system', 'en_revision')`);
      expect(await corregir(editor, 'PP-VIV-9002', 'plazo', 'X', 'Motivo suficientemente largo')).toMatchObject({ ok: false, message: expect.stringContaining('no está publicado') });
    });

    test('la base de datos impide cambiar una cita publicada sin corrección', () => {
      expect(() => d1.raw.exec(`UPDATE statements SET page_end = 43`)).toThrow(/corrección pública/);
    });
  });
});

// Los formularios del panel no se envían con la tecla Intro: el primer botón (el que usa Intro) está desactivado.
// Así nunca se acepta o publica algo por accidente al escribir una nota.
import { readdirSync as _rd, readFileSync as _rf, statSync as _st } from 'node:fs';
import { join as _join, dirname as _dirname } from 'node:path';
import { fileURLToPath as _f2p } from 'node:url';
describe('formularios del panel', () => {
  test('todos los formularios de acciones empiezan con el botón que bloquea Intro', () => {
    const dir = _join(_dirname(_f2p(import.meta.url)), '..', 'src', 'pages', 'admin');
    const files: string[] = [];
    const walk = (d: string) => { for (const n of _rd(d)) { const p = _join(d, n); if (_st(p).isDirectory()) walk(p); else if (p.endsWith('.astro')) files.push(p); } };
    walk(dir);
    let forms = 0;
    for (const f of files) {
      for (const m of _rf(f, 'utf8').matchAll(/action="\/admin\/accion">(.{0,120})/g)) {
        forms++;
        expect(m[1], f).toMatch(/^<button type="submit" class="no-enter" disabled hidden/);
      }
    }
    expect(forms).toBeGreaterThan(5);
  });
});
