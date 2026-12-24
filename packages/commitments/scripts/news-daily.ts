// Búsqueda diaria de noticias para la portada. Publica solo lo claro (M-040); lo dudoso queda pendiente en el panel › Noticias.
// Uso: npm run news-daily -w @ag/commitments -- --target staging [--days 3]
//      npm run news-daily -w @ag/commitments -- --target staging --file data/noticias/2026-12-23.json [--publicar]
// --publicar: el asistente ha comprobado que todo el fichero son hechos claros y se publica directamente.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { fetchNewsFeed, NEWS_FEEDS } from '@ag/connectors';
import { finishFetchRunSql, startFetchRunSql } from '@ag/indicators';
import { draftsFromBoe, draftsFromFeed, NewsDraft, saveDrafts } from '../src/news-watch.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const db = dbFrom(args);
const file = args.get('file');
if (file) {
  const list = z.array(NewsDraft).parse(JSON.parse(readFileSync(resolve(ROOT, file), 'utf8')));
  const all = args.has('publicar');
  const r = await saveDrafts(db, list, 'asistente', all ? () => true : undefined);
  console.log(`${db.label} · fichero: ${list.length} · nuevas: ${r.added} · publicadas: ${r.published} · dudosas pendientes: ${r.pending}`);
} else {
  const days = Math.min(Math.max(Number(args.get('days') ?? 3), 1), 15);
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const runId = crypto.randomUUID();
  await db.exec([startFetchRunSql(runId, 'noticias:busqueda-diaria')]);
  const errors: string[] = [];
  let read = 0;
  const drafts: NewsDraft[] = await draftsFromBoe(db, since);
  for (const feed of NEWS_FEEDS) {
    try {
      const entries = await fetchNewsFeed(feed);
      read += entries.length;
      drafts.push(...draftsFromFeed(feed, entries, since));
    } catch (e) {
      errors.push(`${feed.name}: ${(e as Error).message}`); // si un medio falla, se sigue con los demás
    }
  }
  const r = await saveDrafts(db, drafts, 'regla');
  await db.exec([finishFetchRunSql(runId, errors.length ? 'error' : 'ok', read, r.added, errors.length ? errors.join(' | ').slice(0, 1000) : null)]);
  console.log(`${db.label} · leídas: ${read} · relevantes: ${drafts.length} · nuevas: ${r.added} · publicadas: ${r.published} · dudosas pendientes: ${r.pending}${errors.length ? ` · errores: ${errors.join(' | ')}` : ''}`);
  if (errors.length === NEWS_FEEDS.length) process.exitCode = 1;
}
