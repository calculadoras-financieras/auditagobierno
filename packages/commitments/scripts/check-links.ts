// Comprueba los enlaces de todas las evidencias y actualiza su estado (nunca sustituye una fuente).
// Uso: npm run check-links -w @ag/commitments -- --target local|staging
import { insertSql, markSourceSql, sqlValue, syncSources } from '@ag/indicators';
import { checkLink } from '../src/evidence.ts';
import { dbFrom, parseArgs } from './common.ts';

const db = dbFrom(parseArgs(process.argv.slice(2)));
await syncSources(db);
const sources = await db.query<{ id: string; url: string }>('SELECT id, url FROM sources');
const evs = await db.query<{ id: string; original_url: string; link_status: string }>('SELECT id, original_url, link_status FROM evidences');
const updates: string[] = [];
for (const e of evs) {
  const r = await checkLink(e.original_url);
  console.log(`${r.status === 'ok' ? '✔' : '⚠'} ${e.id}: ${r.status}${r.http ? ` (HTTP ${r.http})` : ''}${r.note ? ` · ${r.note}` : ''}`);
  updates.push(`UPDATE evidences SET link_status = ${sqlValue(r.status)}, last_link_check_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ${sqlValue(e.id)};`);
  for (const s of sources.filter((x) => x.url === e.original_url)) {
    updates.push(markSourceSql(s.id, r.status === 'no_disponible' ? 'error' : r.http === 403 || r.http === 429 ? 'bloqueado' : 'ok', r.status === 'no_disponible' ? `Enlace no disponible${r.http ? ` (HTTP ${r.http})` : ''}` : null));
  }
  if (r.status !== e.link_status && e.link_status !== 'no_comprobado') {
    updates.push(insertSql('audit_log', { actor: 'system:comprobar-enlaces', action: 'cambio_estado_enlace', entity: 'evidences', entity_id: e.id, note: `${e.link_status} → ${r.status}` }));
  }
  await new Promise((res) => setTimeout(res, 1000));
}
await db.exec(updates);
