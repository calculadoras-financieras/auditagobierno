// Canales de noticias: lectura del RSS y filtro de interés. Los titulares de estas pruebas son FICTICIOS.
import { describe, expect, test } from 'vitest';
import { NEWS_FEEDS, newsTopic, parseNewsFeed } from '../src/index.ts';

const feed = NEWS_FEEDS.find((f) => f.id === 'europapress')!;
const item = (t: string, link: string, date = 'Wed, 23 Dec 2026 23:30:00 GMT') => `<item><title><![CDATA[${t}]]></title><link>${link}</link><description>Texto &lt;b&gt;x&lt;/b&gt;</description><pubDate>${date}</pubDate></item>`;
const rss = (...i: string[]) => `<?xml version="1.0"?><rss version="2.0"><channel><title>x</title>${i.join('')}</channel></rss>`;

describe('lectura del canal', () => {
  test('titular, enlace limpio y día en hora de Madrid', () => {
    const [e] = parseNewsFeed(rss(item('Nueva ministra', 'https://www.europapress.es/a.html?utm_source=rss#x')), feed);
    expect(e).toMatchObject({ title: 'Nueva ministra', url: 'https://www.europapress.es/a.html', date: '2026-12-24' });
  });
  test('se descartan enlaces a otras webs, sin https o sin fecha', () => {
    expect(parseNewsFeed(rss(item('a', 'https://otra.invalid/a'), item('b', 'http://www.europapress.es/b'), item('c', 'javascript:alert(1)'), item('d', 'https://www.europapress.es/d', 'ayer')), feed)).toEqual([]);
  });
  test('una página de error no se toma por un canal vacío', () => {
    expect(() => parseNewsFeed('<html>Bloqueado</html>', feed)).toThrow(/RSS/);
  });
});

describe('qué interesa', () => {
  test.each([
    ['El Congreso aprueba la ley de vivienda', 'aprobaciones'],
    ['Fulana, nombrada ministra de Sanidad', 'nombramientos'],
    ['Dimite el ministro de Hacienda', 'nombramientos'],
    ['El Rey abre la ronda de consultas con los partidos', 'investidura'],
    ['Los nuevos vicepresidentes del Congreso', 'Cortes'],
    ['El Consejo de Ministros prorroga los Presupuestos', 'aprobaciones'],
  ])('sí: %s', (t, topic) => expect(newsTopic(t)).toBe(topic));
  test.each([
    'El partido A acusa al partido B de mentir sobre la ley de vivienda', 'Una encuesta da la victoria al partido A',
    'El juez cita al exministro', 'El presidente del Senado cobrará más', 'Cierra una fábrica en Soria',
  ])('no: %s', (t) => expect(newsTopic(t)).toBeNull());
});
