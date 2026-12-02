// Piezas del plan de lanzamiento: caché de páginas públicas, canal RSS y archivos de marca.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { cacheCopy, isCacheableRequest, isCacheableResponse, PAGE_CACHE_SECONDS } from '../src/lib/page-cache.ts';
import { renderFeed } from '../src/lib/feed.ts';

describe('caché de páginas públicas', () => {
  test('solo GET y nunca el panel ni el buzón', () => {
    expect(isCacheableRequest('GET', '/')).toBe(true);
    expect(isCacheableRequest('GET', '/indicadores/ine-ipc-variacion-anual')).toBe(true);
    expect(isCacheableRequest('POST', '/')).toBe(false);
    for (const p of ['/admin', '/admin/tareas', '/buzon', '/buzon/enviar']) expect(isCacheableRequest('GET', p), p).toBe(false);
    expect(isCacheableRequest('GET', '/administracion-publica')).toBe(true); // empieza por «admin» pero no es el panel
  });
  test('solo respuestas correctas, sin cookies ni marcas de privadas', () => {
    expect(isCacheableResponse(new Response('ok'))).toBe(true);
    expect(isCacheableResponse(new Response('x', { status: 404 }))).toBe(false);
    expect(isCacheableResponse(new Response('x', { status: 503 }))).toBe(false);
    expect(isCacheableResponse(new Response('x', { headers: { 'set-cookie': 'a=b' } }))).toBe(false);
    expect(isCacheableResponse(new Response('x', { headers: { 'cache-control': 'no-store' } }))).toBe(false);
  });
  test('la copia guardada caduca a los 5 minutos y no altera la original', async () => {
    const res = new Response('hola', { headers: { 'content-type': 'text/html' } });
    const copy = cacheCopy(res);
    expect(copy.headers.get('cache-control')).toBe(`public, max-age=${PAGE_CACHE_SECONDS}`);
    expect(res.headers.get('cache-control')).toBeNull();
    expect(await copy.text()).toBe('hola');
    expect(await res.text()).toBe('hola');
  });
});

describe('canal de novedades (RSS)', () => {
  test('ordena por fecha, escapa el texto y limita a 50 entradas', () => {
    const items = Array.from({ length: 60 }, (_, i) => ({
      title: `Corrección <${i}> & más`, path: `/compromisos/PP-VIV-${String(i).padStart(4, '0')}`,
      date: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(), description: 'Motivo "con comillas"', guid: `c-${i}`,
    }));
    const xml = renderFeed('https://web.example', items, new Date('2026-12-02T10:00:00Z'));
    expect(xml.match(/<item>/g)).toHaveLength(50);
    expect(xml.indexOf('c-59')).toBeLessThan(xml.indexOf('c-58'));
    expect(xml).toContain('Corrección &lt;59&gt; &amp; más');
    expect(xml).toContain('Motivo &quot;con comillas&quot;');
    expect(xml).not.toContain('c-9<');
    expect(xml).toContain('<link>https://web.example/compromisos/PP-VIV-0059</link>');
  });
});

describe('archivos de marca', () => {
  test('existen el icono, la imagen para compartir y el kit de prensa', () => {
    const pub = new URL('../public/', import.meta.url);
    for (const f of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'og.png', 'prensa/logo.svg', 'prensa/logo-fondo-oscuro.png',
      'prensa/logo-fondo-claro.png', 'prensa/logo-transparente.png', 'prensa/icono-1024.png', 'prensa/imagen-compartir-1200x630.png',
      'prensa/avatar-redes-400.png', 'prensa/cabecera-redes-1500x500.png']) {
      expect(existsSync(new URL(f, pub)), f).toBe(true);
    }
  });
  test('la página de prensa enlaza todos sus archivos y estos existen', () => {
    const src = readFileSync(new URL('../src/pages/prensa.astro', import.meta.url), 'utf8');
    for (const m of src.matchAll(/\['([a-z0-9.-]+\.(?:png|svg))'/g)) expect(existsSync(new URL(`../public/prensa/${m[1]}`, import.meta.url)), m[1]).toBe(true);
  });
});

describe('cabeceras de los archivos estáticos (public/_headers)', () => {
  test('repiten las cabeceras de seguridad de la web y prohíben ejecutar nada', async () => {
    const { SECURITY_HEADERS } = await import('../src/lib/security-headers.ts');
    const text = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').toLowerCase();
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (k === 'content-security-policy') continue;
      expect(text, k).toContain(`${k}: ${v}`.toLowerCase());
    }
    expect(text).toContain("default-src 'none'");
    expect(text).toContain("frame-ancestors 'none'");
  });
});
