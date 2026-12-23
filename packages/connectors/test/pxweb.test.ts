import { describe, expect, test } from 'vitest';
import { fetchSegSocialAfiliados } from '../src/index.ts';

const select = (name: string, texts: string[]) => `<select name="${name}">${texts.map((t, i) => `<option value="${i}">${t}</option>`).join('')}</select>`;
const form = `<input type="hidden" name="__VIEWSTATE" value="abc" />${select('periodo', ['201712', '202610'])}${select('pais', ['TOTAL', '724. Espa&#241;a', '8. Albania'])}${select('regimen', ['TOTAL REGIMEN'])}${select('sexo', ['TOTAL SEXO', 'Mujer'])}<input type="submit" name="x$ButtonViewTable" value="Continuar" />`;
const csv = ['"Afiliados medios por Período, País, Régimen y Sexo"', '', '"Período";"País";"TOTAL REGIMEN TOTAL SEXO"', '"202610";"TOTAL";1100', '"202610";"724. España";850'].join('\r\n');

function fake(result: string) {
  const calls: { url: string; body: string; cookie: string }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: String(init.body ?? ''), cookie: (init.headers as Record<string, string>).Cookie ?? '' });
    if (url.includes('downloadfile=')) return new Response(Buffer.from(csv, 'latin1'), { headers: { 'content-type': 'application/csv' } });
    if (init.method === 'POST') return new Response('', { status: 302, headers: { location: 'table/tableViewLayout1/' } });
    if (url.endsWith('tableViewLayout1/')) return new Response(result, { headers: { 'content-type': 'text/html' } });
    return new Response(form, { headers: { 'content-type': 'text/html', 'set-cookie': 'ASP.NET_SessionId=s1; path=/' } });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe('PX-Web: descarga con el formulario de la tabla', () => {
  test('elige solo lo necesario, conserva la sesión y descarga el CSV', async () => {
    const { impl, calls } = fake('<input value="x?downloadfile=FileTypeCsvWithHeadingAndSemiColon" />');
    const r = await fetchSegSocialAfiliados('extranjeros', { fetchImpl: impl });
    expect(r.observations.map((o) => [o.period, o.valueNumeric])).toEqual([['2026-10', 250]]);
    const sent = new URLSearchParams(calls[1]!.body);
    expect(sent.get('__VIEWSTATE')).toBe('abc');
    expect(sent.getAll('periodo')).toEqual(['1']); // 2017 queda fuera
    expect(sent.getAll('pais')).toEqual(['0', '1']);
    expect(sent.getAll('sexo')).toEqual(['0']);
    expect(calls[2]!.cookie).toBe('ASP.NET_SessionId=s1');
  });
  test('si la página cambia, falla en vez de descargar otra cosa', async () => {
    const { impl } = fake('<p>sin descargas</p>');
    await expect(fetchSegSocialAfiliados('total', { fetchImpl: impl })).rejects.toThrow(/CSV/);
  });
});
