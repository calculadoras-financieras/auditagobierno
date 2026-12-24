// Nombre público de la web (M-038): los textos aprobados con el nombre anterior se muestran con el actual, sin tocar la base de datos.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SITE_NAME, withCurrentName } from '@ag/core';
import { expect, test } from 'vitest';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(`${dir}/${f}`).isDirectory() ? files(`${dir}/${f}`) : [`${dir}/${f}`]));

test('sustituye el nombre anterior y no toca nada más', () => {
  expect(withCurrentName('AuditaGobierno conserva cada revisión; AuditaGobierno no elige.')).toBe(`${SITE_NAME} conserva cada revisión; ${SITE_NAME} no elige.`);
  expect(withCurrentName('https://github.com/calculadoras-financieras/auditagobierno')).toContain('/auditagobierno');
});

test('ninguna página pública lleva escrito el nombre anterior', () => {
  // Las tareas del propietario citan carpetas y widgets que siguen llamándose así.
  const old = files(SRC).filter((f) => !f.endsWith('owner-tasks.ts') && /AuditaGobierno|Audita<(span|tspan)/.test(readFileSync(f, 'utf8')));
  expect(old).toEqual([]);
});
