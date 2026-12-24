// Reúne los datos publicados de cada imagen para compartir y elige el dibujo (lib/share-card.ts).
import { CAUSALITY_NOTICE } from '@ag/core';
import { pagesLabel } from './commitments.ts';
import { formatPeriod } from './format.ts';
import { deadlineState, termProgress, todayMadrid } from './legislature.ts';
import { getNews, SECTION_LABEL } from './news.ts';
import { cachedCommitments, cachedSparks, isGoverning, loadClock, loadDatedPromises, ofParty, partyBySlug, partyNames } from './overview.ts';
import { dataCard, listCard, newsCard, promiseCard, scoreCard, type Shape } from './share-card.ts';
import { joinY, partyName, partyThe } from './simple-status.ts';
import { countByStatus, STATUS_ORDER } from './status-style.ts';

/** «del PP», «de Vox». */
const ofPartyName = (p: string) => (partyThe(p).startsWith('el ') ? `del ${partyName(p)}` : `de ${partyName(p)}`);
const programme = (p: string) => `Fuente: programa electoral ${ofPartyName(p)}`;
const dmy = (d: string) => d.split('-').reverse().join('-');
export const NOT_STARTED = 'Todavía no hay Gobierno: el plazo empieza a contar con su toma de posesión.';

export async function buildCard(db: D1Database, route: string, shape: Shape, host: string): Promise<string | null> {
  const m = /^(marcador|(partido|lista|promesa|tema|dato|noticia)\/([A-Za-z0-9_-]{1,80}))\.svg$/.exec(route);
  if (!m) return null;
  const kind = m[2] ?? 'marcador';
  const id = m[3] ?? '';
  const today = todayMadrid();
  const clock = await loadClock(db, today);
  const governing = isGoverning(clock);
  const term = termProgress(clock);
  const time = term ? `Día ${term.day.toLocaleString('es-ES')} de ${term.total.toLocaleString('es-ES')} de Gobierno` : undefined;
  const foot = (source: string, path: string) => ({ date: dmy(today), source, link: `${host}${path}` });

  if (kind === 'noticia') {
    const n = /^[0-9a-f-]{36}$/.test(id) ? await getNews(db, id) : null;
    return n && newsCard({ kicker: SECTION_LABEL[n.section], headline: n.headline, day: dmy(n.news_date), source: n.source_name, foot: foot('Noticia publicada tras revisión humana', '/noticias') }, shape);
  }
  if (kind === 'dato') {
    const s = (await cachedSparks(db)).get(id);
    if (!s) return null;
    const start = (await loadClock(db, today))?.inauguration ?? null;
    const before = !start || s.lastEnd < start;
    return dataCard({
      name: s.name, value: s.value, unit: s.unit, period: `${s.period}${s.provisional ? ' (provisional)' : ''}`, before: s.yearAgo, points: s.points, category: s.categoryId, startsAt: start,
      note: before ? 'Dato anterior al nuevo Gobierno: es el punto de partida.' : CAUSALITY_NOTICE, foot: foot(`Fuente: ${s.organism}`, `/indicadores/${id}`),
    }, shape);
  }

  const items = await cachedCommitments(db);
  const source = 'Fuente: programas electorales';
  if (kind === 'marcador') {
    return items.length ? scoreCard({ title: '¿Cumplen lo que prometieron?', subtitle: `${items.length} promesas de ${joinY(partyNames(items).map(partyName))}`, counts: countByStatus(items), governing, time, foot: foot(source, '/') }, shape) : null;
  }
  if (kind === 'partido') {
    const p = partyBySlug(items, id);
    if (!p) return null;
    const own = ofParty(items, p);
    return scoreCard({ title: `¿Cumple ${partyThe(p)}?`, subtitle: `${own.length} promesas de su programa electoral`, counts: countByStatus(own), governing, time, foot: foot(programme(p), `/partidos/${id}`) }, shape);
  }
  if (kind === 'lista') {
    const sep = id.indexOf('-');
    const p = partyBySlug(items, id.slice(0, sep));
    const status = id.slice(sep + 1);
    if (!p || !(STATUS_ORDER as string[]).includes(status)) return null;
    const own = ofParty(items, p);
    const list = own.filter((i) => i.evaluation_status === status);
    return list.length ? listCard({ party: partyName(p), status, items: list.map((i) => i.normalized_text), total: own.length, governing, time, foot: foot(programme(p), `/partidos/${id.slice(0, sep)}`) }, shape) : null;
  }
  if (kind === 'tema') {
    const list = items.filter((i) => i.category_id === id);
    if (!list.length) return null;
    const by = partyNames(list).map((p) => `${ofParty(list, p).length} ${ofPartyName(p)}`).join(' · ');
    return scoreCard({ title: list[0]!.category_name, subtitle: `${list.length} ${list.length === 1 ? 'promesa' : 'promesas'}: ${by}`, counts: countByStatus(list), governing, time, category: id, foot: foot(source, `/temas/${id}`) }, shape);
  }
  // Una promesa.
  const c = items.find((i) => i.public_code === id);
  if (!c) return null;
  const st = await db
    .prepare(`SELECT s.page_number, s.page_end, e.kind FROM v_public_statements s JOIN v_public_evidences e ON e.id = s.evidence_id WHERE s.commitment_id = ? AND s.statement_kind IN ('promesa_explicita', 'compromiso_condicionado', 'objetivo_general') ORDER BY s.statement_date, s.id LIMIT 1`)
    .bind(c.id).first<{ page_number: number | null; page_end: number | null; kind: string }>();
  let note = governing ? '' : NOT_STARTED;
  if (governing) {
    const plazo = (await loadDatedPromises(db, items)).find((d) => d.code === id)?.plazo;
    const d = plazo ? deadlineState(plazo, (await loadClock(db, today))!.inauguration, today) : null;
    const ev = c.evaluation_status === 'no_evaluable' ? null : await db.prepare('SELECT evaluated_at FROM v_public_evaluations WHERE commitment_id = ? ORDER BY evaluated_at DESC LIMIT 1').bind(c.id).first<{ evaluated_at: string }>();
    note = [
      term ? `Día ${term.day.toLocaleString('es-ES')} de Gobierno.` : '',
      ev ? `Última revisión: ${dmy(ev.evaluated_at.slice(0, 10))}.` : 'Aún sin evaluación aprobada.',
      d?.due ? (d.expired ? `El plazo venció el ${formatPeriod(d.due)}.` : `Plazo: ${formatPeriod(d.due)} (quedan ${d.daysLeft} días).`) : c.deadline_text ? `Plazo: ${c.deadline_text}.` : 'Plazo: final de la legislatura.',
    ].filter(Boolean).join(' ');
  }
  const where = st?.kind === 'programa_electoral' ? `programa electoral ${joinY(c.parties.split(', ').map(ofPartyName))}` : 'declaración pública';
  return promiseCard({
    parties: c.parties, text: c.normalized_text, status: c.evaluation_status, governing, category: c.category_id, note,
    foot: foot(`Fuente: ${where}${st?.page_number ? `, ${pagesLabel(st.page_number, st.page_end, true)}` : ''}`, `/compromisos/${id}`),
  }, shape);
}
