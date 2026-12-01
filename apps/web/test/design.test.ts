// Pruebas de la Fase 5 (diseño): dibujos por área, datos de portada del CIS, minigráficas, estados y contraste.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { EVALUATION_STATUSES } from '@ag/core';
import { ILLUSTRATED_CATEGORIES, illustrationFor } from '../src/lib/illustrations.ts';
import { allBarometers, Barometer, currentBarometer } from '../src/lib/portada.ts';
import { renderSparkline } from '../src/lib/sparkline.ts';
import { countByStatus, STATUS_ORDER, statusColor, statusIcon } from '../src/lib/status-style.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const seed = readFileSync(join(ROOT, 'packages', 'db', 'migrations', '0007_datos_base.sql'), 'utf8');
const CATEGORY_IDS = [...seed.slice(seed.indexOf('INSERT INTO categories'), seed.indexOf('INSERT INTO parties')).matchAll(/\('([a-z-]+)',\s+\d+,/g)].map((m) => m[1]!);
const theme = readFileSync(join(ROOT, 'apps', 'web', 'src', 'styles', 'theme.css'), 'utf8');

describe('dibujos por área', () => {
  test('hay un dibujo propio para cada una de las 26 áreas', () => {
    expect(CATEGORY_IDS).toHaveLength(26);
    for (const id of CATEGORY_IDS) expect(ILLUSTRATED_CATEGORIES, id).toContain(id);
  });
  test('un área desconocida usa el dibujo genérico', () => {
    expect(illustrationFor('no-existe')).toBe(illustrationFor('otros'));
    expect(illustrationFor(null)).toBe(illustrationFor('otros'));
  });
  test('los dibujos solo contienen formas SVG simples (sin texto, imágenes ni scripts)', () => {
    for (const id of ILLUSTRATED_CATEGORIES) {
      const svg = illustrationFor(id);
      expect(svg).not.toMatch(/<(script|text|image|foreignObject)|href|on\w+=/i);
      expect(svg).toMatch(/^<(path|rect|circle|ellipse)/);
    }
  });
});

describe('portada: barómetro del CIS', () => {
  const list = allBarometers();
  test('los ficheros de data/portada son válidos y citan la fuente oficial', () => {
    expect(list.length).toBeGreaterThan(0);
    for (const b of list) {
      expect(b.url).toMatch(/^https:\/\/www\.cis\.es\//);
      for (const p of b.problemas) for (const c of p.categorias) expect(CATEGORY_IDS, c).toContain(c);
    }
  });
  test('cifras de noviembre de 2026 tal como las publica el CIS (nota del 23-11-2026)', () => {
    const nov = list.find((b) => b.estudio === '3587')!;
    expect(nov.problemas.map((p) => [p.nombre, p.porcentaje])).toEqual([
      ['La vivienda', 59.5],
      ['Los problemas de índole económica', 24.7],
      ['La calidad del empleo', 23.9],
      ['La inmigración', 23.1],
    ]);
  });
  const base = list[0]!;
  test('sin aprobación humana no se muestra en público; en desarrollo sí, marcado como pendiente', () => {
    const pending = { ...base, aprobado_por: null, aprobado_el: null };
    expect(currentBarometer(false, [pending])).toBeNull();
    expect(currentBarometer(true, [pending])).toEqual({ data: pending, pending: true });
  });
  test('se muestra el más reciente aprobado', () => {
    const old = { ...base, publicado: '2026-10-20', aprobado_por: 'u-propietario', aprobado_el: '2026-10-21' };
    const newer = { ...base, publicado: '2026-11-23', aprobado_por: null, aprobado_el: null };
    expect(currentBarometer(false, [newer, old])).toEqual({ data: old, pending: false });
  });
  test('rechaza enlaces que no son del CIS y porcentajes imposibles', () => {
    expect(Barometer.safeParse({ ...base, url: 'https://example.com/x' }).success).toBe(false);
    expect(Barometer.safeParse({ ...base, problemas: [{ nombre: 'Algo', porcentaje: 120, categorias: ['vivienda'] }] }).success).toBe(false);
  });
});

describe('minigráficas', () => {
  test('dibuja una línea y el punto final; con menos de 2 datos no dibuja nada', () => {
    const svg = renderSparkline([{ t: '2026-01-15', v: 1 }, { t: '2026-02-15', v: 3 }, { t: '2026-03-15', v: 2 }], { label: 'IPC <prueba>' });
    expect(svg).toContain('class="spark-line"');
    expect(svg).toContain('class="spark-end"');
    expect(svg).toContain('aria-label="IPC &lt;prueba>"');
    expect(renderSparkline([{ t: '2026-01-15', v: 1 }], { label: 'x' })).toBe('');
  });
  test('ordena por fecha y el último punto queda a la derecha', () => {
    const svg = renderSparkline([{ t: '2026-03-15', v: 2 }, { t: '2026-01-15', v: 1 }], { label: 'x', width: 100, height: 20 });
    expect(svg).toMatch(/cx="95\.0"/);
  });
});

describe('estados de cumplimiento', () => {
  test('todos los estados tienen orden, icono y color propio en los dos modos', () => {
    expect([...STATUS_ORDER].sort()).toEqual([...EVALUATION_STATUSES].sort());
    for (const s of EVALUATION_STATUSES) {
      expect(statusIcon(s).length).toBeGreaterThan(10);
      expect(statusColor(s)).toBe(`var(--st-${s})`);
      expect(theme.match(new RegExp(`--st-${s}:`, 'g'))?.length, s).toBe(2);
    }
  });
  test('cuenta por estado en el orden de presentación', () => {
    expect(countByStatus([{ evaluation_status: 'no_evaluable' }, { evaluation_status: 'cumplido' }, { evaluation_status: 'no_evaluable' }]))
      .toEqual([{ status: 'cumplido', n: 1 }, { status: 'no_evaluable', n: 2 }]);
  });
});

describe('contraste de colores (WCAG)', () => {
  const block = (sel: string) => {
    const i = theme.indexOf(sel);
    const body = theme.slice(theme.indexOf('{', i), theme.indexOf('}', i));
    return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!]));
  };
  const lum = (h: string) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x! + 0.05) / (y! + 0.05);
  };
  for (const [mode, sel] of [['oscuro', ":root[data-theme='dark']"], ['claro', ":root[data-theme='light']"]] as const) {
    test(`modo ${mode}: texto ≥ 4,5:1 e iconos de estado ≥ 3:1`, () => {
      const t = block(sel);
      for (const fg of ['text', 'muted', 'accent']) for (const bg of ['bg', 'surface', 'surface-2']) expect(ratio(t[fg]!, t[bg]!), `${fg}/${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const s of EVALUATION_STATUSES) expect(ratio(t[`st-${s}`]!, t['surface']!), s).toBeGreaterThanOrEqual(3);
    });
  }
});
