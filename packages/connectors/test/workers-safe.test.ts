// La web (Cloudflare Workers) importa partes de este paquete. En Workers no existe `import.meta.url` como ruta de fichero:
// una ruta calculada al cargar el módulo con fileURLToPath(import.meta.url) rompe la página entera (error 500).
// Pasó el 02-12-2026 con los botones del panel. Esta prueba impide que vuelva a ocurrir.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..', 'src');

describe('código seguro para Cloudflare Workers', () => {
  for (const f of readdirSync(SRC).filter((x) => x.endsWith('.ts'))) {
    it(`${f}: no calcula rutas de fichero sin protección al cargarse`, () => {
      const text = readFileSync(join(SRC, f), 'utf8');
      for (const [i, line] of text.split('\n').entries()) {
        if (!line.includes('fileURLToPath(import.meta.url)')) continue;
        const context = text.split('\n').slice(Math.max(0, i - 2), i + 1).join('\n');
        expect(context, `${f}:${i + 1}`).toContain("import.meta.url.startsWith('file:')");
      }
    });
  }
});
