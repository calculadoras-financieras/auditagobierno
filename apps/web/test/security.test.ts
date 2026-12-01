// Pruebas de las cabeceras de seguridad (Fase 17) y de las huellas de los scripts en línea (CSP).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { applySecurityHeaders, SECURITY_HEADERS } from '../src/lib/security-headers.ts';
import { INLINE_SCRIPTS, inlineScriptHashes } from '../src/inline/hashes.mjs';

describe('cabeceras de seguridad', () => {
  test('se añaden todas y la CSP de Astro no se pisa: la nuestra se suma como segunda política', () => {
    const h = new Headers({ 'content-security-policy': "script-src 'self' 'sha256-abc'" });
    applySecurityHeaders(h);
    expect(h.get('content-security-policy')).toBe(`script-src 'self' 'sha256-abc', ${SECURITY_HEADERS['content-security-policy']}`);
    for (const k of Object.keys(SECURITY_HEADERS)) expect(h.get(k), k).toBeTruthy();
    expect(h.get('x-frame-options')).toBe('DENY');
  });
  test('sin CSP previa queda solo la nuestra', () => {
    const h = new Headers();
    applySecurityHeaders(h);
    expect(h.get('content-security-policy')).toBe(SECURITY_HEADERS['content-security-policy']);
  });
});

describe('scripts en línea autorizados por huella', () => {
  test('las huellas corresponden exactamente al contenido de cada fichero', () => {
    const expected = INLINE_SCRIPTS.map((f) => `sha256-${createHash('sha256').update(readFileSync(new URL(`../src/inline/${f}`, import.meta.url), 'utf8')).digest('base64')}`);
    expect(inlineScriptHashes()).toEqual(expected);
  });
  test('los componentes insertan esos ficheros sin modificarlos', () => {
    for (const [comp, file] of [['ThemeInit.astro', 'theme-init.js'], ['ThemeToggle.astro', 'theme-toggle.js']]) {
      const src = readFileSync(new URL(`../src/components/${comp}`, import.meta.url), 'utf8');
      expect(src, comp).toContain(`import code from '../inline/${file}?raw';`);
      expect(src, comp).toContain('<script is:inline set:html={code} />');
    }
  });
});
