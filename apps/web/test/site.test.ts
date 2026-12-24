// robots.txt según el entorno.
import { describe, expect, test, vi } from 'vitest';
vi.mock('cloudflare:workers', () => ({ env: {} }));
const { robotsTxt } = await import('../src/lib/site.ts');
describe('robots.txt', () => {
  test('fuera de producción lo bloquea todo; en producción solo el panel y la API', () => {
    expect(robotsTxt('staging', 'https://x.invalid')).toBe('User-agent: *\nDisallow: /\n');
    expect(robotsTxt('development', 'https://x.invalid')).toContain('Disallow: /\n');
    const p = robotsTxt('production', 'https://ejemplo.invalid');
    expect(p).toContain('Disallow: /admin');
    expect(p).toContain('Disallow: /tarjeta/');
    expect(p).toContain('Sitemap: https://ejemplo.invalid/sitemap.xml');
    expect(p).not.toMatch(/Disallow: \/\n/);
  });
});
