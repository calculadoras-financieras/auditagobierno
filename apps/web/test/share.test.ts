// Vista sencilla e imágenes para compartir: palabras, contraste, textos que caben, total siempre presente y escape.
import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, test, vi } from 'vitest';
import { EVALUATION_STATUSES } from '@ag/core';
vi.mock('cloudflare:workers', () => ({ env: {} }));
import { dataCard, fit, listCard, newsCard, one, promiseCard, scoreCard, textWidth, type Shape } from '../src/lib/share-card.ts';
import { bandColor, simpleLabel, whoPromised } from '../src/lib/simple-status.ts';
import { canonicalSearch } from '../src/lib/page-cache.ts';
import { cleanFilters, filterCommitments, type CommitmentListItem } from '../src/lib/commitments.ts';
import { frontNews, newsDay, type NewsItem } from '../src/lib/news.ts';
import { ogFor, OG_PARTIES } from '../src/lib/og.ts';
import { clearMemo, memo } from '../src/lib/memo.ts';
import { validateSuggestion, VALIDATION_ERRORS } from '../src/lib/suggestions.ts';
import { buildCard } from '../src/lib/share-data.ts';
import { FakeD1 } from './d1-sqlite.ts';

const foot = { date: '23-12-2026', source: 'Fuente: prueba', link: 'web.invalid/x' };
const SHAPES: Shape[] = ['cuadrada', 'ancha'];
const lum = (h: string) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};

describe('palabras sencillas', () => {
  test('letra blanca legible (≥ 4,5:1) sobre el color de cada estado', () => {
    for (const s of EVALUATION_STATUSES) expect(1.05 / (lum(bandColor(s)) + 0.05), s).toBeGreaterThanOrEqual(4.5);
  });
  test('antes del Gobierno es «Por empezar»; después, «Sin evaluar»; nunca se confunde con incumplida', () => {
    expect(simpleLabel('no_evaluable', false)).toBe('Por empezar');
    expect(simpleLabel('no_evaluable', true)).toBe('Sin evaluar');
    expect(new Set(EVALUATION_STATUSES.map((s) => simpleLabel(s, true))).size).toBe(EVALUATION_STATUSES.length);
    expect(simpleLabel('algo-raro', true)).toBe('Sin evaluar');
  });
  test('mientras no venza el plazo es «Pendiente», no un fallo', () => {
    expect(simpleLabel('sin_avances_acreditados', true)).toBe('Pendiente');
  });
  test('las imágenes dicen cuánto Gobierno ha pasado', () => {
    for (const s of SHAPES) {
      const time = 'Día 30 de 1.400 de Gobierno';
      expect(scoreCard({ title: 'x', subtitle: 'y', counts: [{ status: 'sin_avances_acreditados', n: 9 }], governing: true, time, foot }, s)).toContain(time);
      expect(listCard({ party: 'PP', status: 'sin_avances_acreditados', items: ['Una'], total: 9, governing: true, time, foot }, s)).toContain(time);
    }
  });
  test('quién lo prometió', () => {
    expect(whoPromised('PP')).toBe('El PP prometió');
    expect(whoPromised('PP, VOX')).toBe('El PP y Vox prometieron');
  });
});

describe('imágenes', () => {
  const nasty = 'Bajar <b>impuestos</b> & "tasas" ' + 'infraestructuras hidráulicas '.repeat(20);
  test('cada imagen es un SVG correcto, con fecha, fuente, marca y aviso de independencia, y escapa el texto', () => {
    for (const shape of SHAPES) {
      const all = [
        promiseCard({ parties: 'PP', text: nasty, status: 'incumplido', governing: true, category: 'vivienda', note: nasty, foot }, shape),
        listCard({ party: 'PP', status: 'cumplido', items: Array(9).fill(nasty), total: 329, governing: true, foot }, shape),
        newsCard({ kicker: 'Gobierno', headline: nasty, day: '23-12-2026', source: 'Medio', foot }, shape),
        scoreCard({ title: nasty, subtitle: nasty, counts: [{ status: 'cumplido', n: 3 }, { status: 'no_evaluable', n: 400 }], governing: true, foot }, shape),
        dataCard({ name: nasty, value: '1.234.567,89', unit: nasty, period: 'x', before: { value: '1', period: 'x' }, points: [{ t: '2025-01-01', v: 1 }, { t: '2026-01-01', v: 1 }], category: null, startsAt: '2025-06-01', note: nasty, foot }, shape),
      ];
      for (const svg of all) {
        expect(svg).toMatch(/^<svg [\s\S]*<\/svg>$/);
        expect(svg).not.toMatch(/<b>|NaN|undefined|<script|foreignObject|href=/);
        expect(svg.match(/<(g|text|svg|tspan)\b/g)!.length).toBe(svg.match(/<\/(g|text|svg|tspan)>/g)!.length);
        for (const s of ['Estado a 23-12-2026', 'Fuente: prueba', 'Iniciativa independiente y no gubernamental', 'web.invalid/x']) expect(svg).toContain(s);
      }
    }
  });
  test('una lista siempre dice de cuántas promesas se trata', () => {
    for (const s of SHAPES) expect(listCard({ party: 'PP', status: 'incumplido', items: ['Una'], total: 329, governing: true, foot }, s)).toContain('de 329 promesas en total');
  });
  test('el marcador enseña las cuatro cifras aunque sean 0 y el resto de estados', () => {
    for (const s of SHAPES) {
      const svg = scoreCard({ title: 'x', subtitle: 'y', counts: [{ status: 'cumplido', n: 7 }, { status: 'parcialmente_cumplido', n: 2 }], governing: true, foot }, s);
      for (const w of ['Cumplidas', 'En marcha', 'Pendientes', 'Incumplidas', '2 a medias']) expect(svg).toContain(w);
    }
  });
  test('antes del Gobierno el marcador no da cifras de cumplimiento', () => {
    const svg = scoreCard({ title: 'x', subtitle: 'y', counts: [{ status: 'no_evaluable', n: 9 }], governing: false, foot });
    expect(svg).toContain('El contador empieza cuando haya Gobierno');
    expect(svg).not.toContain('Incumplidas');
  });
  test('los textos caben en su sitio', () => {
    const f = fit(nasty, 900, 300, 80, 30);
    expect(f.lines.every((l) => textWidth(l, f.size) <= 900)).toBe(true);
    expect(f.lines.length * f.size * 1.22).toBeLessThanOrEqual(300);
    expect(f.lines.at(-1)).toMatch(/…$/);
    const o = one(nasty, 500, 40, 20);
    expect(textWidth(o.text, o.size)).toBeLessThanOrEqual(500);
  });
  test('direcciones desconocidas o manipuladas: no hay imagen', async () => {
    const db = new FakeD1().asD1();
    for (const r of ['', 'x.svg', 'promesa/NO-EXI-0001.svg', "dato/a'b.svg", 'lista/pp-inventado.svg', 'lista/pp-cumplido.svg', 'partido/pp.svg', 'noticia/123.svg', '../admin.svg']) expect(await buildCard(db, r, 'cuadrada', 'x'), r).toBeNull();
  });
  test('existen todas las imágenes de vista previa de enlaces', () => {
    const has = (p: string) => existsSync(new URL(`../public${p}`, import.meta.url));
    for (const p of OG_PARTIES) for (const s of EVALUATION_STATUSES) for (const g of [true, false]) expect(has(ogFor.promise(p, s, g)), `${p} ${s}`).toBe(true);
    expect(has(ogFor.party('PP')) && has(ogFor.party('VOX'))).toBe(true);
    expect(ogFor.promise('OTRO', 'cumplido', true)).toBe('/og.png');
  });
});

describe('noticias en la portada', () => {
  const n = (section: 'promesa' | 'gobierno', news_date: string) => ({ section, news_date }) as NewsItem;
  test('los avances desaparecen a los 7 días; nada con fecha futura', () => {
    const r = frontNews([n('promesa', '2026-12-16'), n('promesa', '2026-12-15'), n('gobierno', '2026-12-15'), n('gobierno', '2026-12-24')], '2026-12-23');
    expect(r.progress).toHaveLength(1);
    expect(r.government).toHaveLength(1);
  });
  test('hoy, ayer o la fecha', () => {
    expect([newsDay('2026-12-23', '2026-12-23'), newsDay('2026-12-22', '2026-12-23'), newsDay('2026-12-01', '2026-12-23')]).toEqual(['Hoy', 'Ayer', '01-12-2026']);
  });
});

describe('protección de la web pública', () => {
  test('los parámetros inventados se quitan sin consultar la base de datos', () => {
    expect(canonicalSearch('/', '?x=1')).toBe('');
    expect(canonicalSearch('/', '')).toBeNull();
    expect(canonicalSearch('/compromisos', '?partido=pp&fbclid=abc')).toBe('?partido=pp');
    expect(canonicalSearch('/compromisos', '?partido=pp')).toBeNull();
    expect(canonicalSearch('/compromisos', '?q=vivienda&pagina=2')).toBeNull();
    expect(canonicalSearch('/compromisos', '?pagina=99999')).toBe('');
    expect(canonicalSearch('/tarjeta/partido/pp.svg', '?f=ancha')).toBeNull();
    expect(canonicalSearch('/indicadores/x', '?desde=7')).toBe('');
  });
  test('quitar los parámetros nunca entra en bucle', () => {
    for (const s of ['?q=año nuevo', '?q=I%2BD', '?partido=&categoria=vivienda&estado=&tipo=', '?q=a b&estado=cumplido', '?']) {
      const c = canonicalSearch('/compromisos', s);
      if (c !== null) expect(canonicalSearch('/compromisos', c), s).toBeNull();
    }
  });
  test('la memoria breve no repite la consulta y caduca', async () => {
    clearMemo();
    let n = 0;
    const load = async () => ++n;
    expect([await memo('k', 100, load, 0), await memo('k', 100, load, 50), await memo('k', 100, load, 200)]).toEqual([1, 1, 2]);
  });
  test('los avisos del buzón salen de una lista cerrada', () => {
    const v = validateSuggestion(() => '');
    expect(v.ok).toBe(false);
    if (!v.ok) expect(VALIDATION_ERRORS[v.code]).toBe(v.message);
    const page = readFileSync(new URL('../src/pages/buzon/index.astro', import.meta.url), 'utf8');
    expect(page).toContain('VALIDATION_ERRORS');
  });
});

describe('buscador de promesas', () => {
  const c = (o: object) => ({ public_code: 'PP-VIV-0001', normalized_text: 'Construir más viviendas', category_name: 'Vivienda', category_id: 'vivienda', parties: 'PP, VOX', evaluation_status: 'no_evaluable', commitment_type: 'cuantitativo', ...o }) as CommitmentListItem;
  test('sin distinguir tildes ni mayúsculas, y por partido', () => {
    const items = [c({}), c({ parties: 'VOX', normalized_text: 'Reforma energética', category_name: 'Energía', category_id: 'energia' })];
    const f = (s: string) => filterCommitments(items, cleanFilters(new URLSearchParams(s))).length;
    expect([f('q=MAS viviendas'), f('q=energetica'), f('partido=pp'), f('partido=vox'), f('categoria=energia'), f('q=zzz'), f('')]).toEqual([1, 1, 1, 2, 1, 0, 2]);
  });
});
