// M-042: la web pública no dice quién ha aprobado o revisado cada cosa. Responde de todo el responsable de la web.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..', 'src');
const PUBLIC_FILES = [
  ...['pages', 'components', 'layouts'].flatMap((dir) =>
    readdirSync(join(SRC, dir), { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.(astro|ts)$/.test(f) && !f.startsWith('admin'))
      .map((f) => join(dir, f))),
  ...['export.ts', 'share-card.ts', 'share-data.ts', 'feed.ts'].map((f) => join('lib', f)),
];
const FIRMA = /pendiente de (su )?revisión|revisión humana|(aprobad|revisad)[oa]s? (expresamente )?por (el |la |una? )?(editor|persona|propietari|responsable|claude|asistente)|publicad[ao] con (su )?autorización/i;

describe('la web pública no firma las aprobaciones', () => {
  it.each(PUBLIC_FILES)('%s', (file) => {
    const visible = readFileSync(join(SRC, file), 'utf8').replace(/^\s*\/\/.*$/gm, ''); // los comentarios del código no se ven
    expect(visible.match(FIRMA)?.[0]).toBeUndefined();
  });
});
