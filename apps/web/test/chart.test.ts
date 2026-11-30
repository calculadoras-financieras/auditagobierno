import { describe, expect, test } from 'vitest';
import { fmtNumber, midDate, niceTicks, renderLineChart, type ChartSeries } from '../src/lib/chart.ts';

const pts = (vals: Array<[string, number | null, boolean?]>) =>
  vals.map(([date, value, provisional]) => ({ date, period: date.slice(0, 7), value, provisional: provisional ?? false }));

describe('Gráfica SVG', () => {
  test('sin datos no se dibuja nada (la página muestra un estado vacío)', () => {
    expect(renderLineChart([{ key: 'series-1', label: 'A', points: [] }], { title: 'T', unit: '%' }).empty).toBe(true);
  });

  test('números con formato español y marcas limpias', () => {
    expect(fmtNumber(2.6632)).toBe('2,66');
    expect(fmtNumber(10.18)).toBe('10,18');
    expect(niceTicks(9.87, 10.83)).toEqual([9.8, 10, 10.2, 10.4, 10.6, 10.8, 11]);
    expect(niceTicks(-11, 5)).toContain(0);
  });

  test('punto medio de un trimestre', () => {
    expect(midDate('2026-07-01', '2026-09-30')).toBe('2026-08-15');
  });

  test('etiqueta solo el último valor, marca los provisionales y no contiene NaN', () => {
    const s: ChartSeries[] = [{ key: 'series-1', label: 'IPC', points: pts([['2026-09-15', 4.9], ['2026-10-15', 4.9], ['2026-11-15', 4.1, true]]) }];
    const r = renderLineChart(s, { title: 'Inflación', unit: '% (tasa)' });
    expect(r.svg).not.toContain('NaN');
    expect(r.svg.match(/class="end-label"/g)).toHaveLength(1);
    expect(r.svg).toContain('4,1 %');
    expect(r.svg).toContain('class="end series-1 is-prov"');
    expect(r.hover.at(-1)!.rows[0]!.value).toBe('4,1 % (provisional)');
  });

  test('un periodo sin dato corta la línea: no se interpola', () => {
    const s: ChartSeries[] = [{ key: 'series-1', label: 'A', points: pts([['2026-01-15', 1], ['2026-02-15', null], ['2026-03-15', 3]]) }];
    const d = /<path class="line series-1" d="([^"]+)"/.exec(renderLineChart(s, { title: 'T', unit: '%' }).svg)![1]!;
    expect(d.match(/M/g)).toHaveLength(2);
  });

  test('dos series comparten el tooltip por fecha y los textos se escapan', () => {
    const s: ChartSeries[] = [
      { key: 'series-1', label: 'INE <EPA>', points: pts([['2026-08-15', 10.18]]) },
      { key: 'series-2', label: 'Eurostat', points: pts([['2026-08-15', 10.2]]) },
    ];
    const r = renderLineChart(s, { title: 'Paro "comparado"', unit: '% de la población activa' });
    expect(r.hover).toHaveLength(1);
    expect(r.hover[0]!.rows).toHaveLength(2);
    expect(r.svg).not.toContain('<EPA>');
    expect(r.svg).toContain('&quot;comparado&quot;');
  });

  test('series de distinta frecuencia: el recuadro muestra ambas; la tabla no repite valores', () => {
    const monthly = [
      { date: '2024-05-16', period: '2024-05', value: 11.6, provisional: false, periodStart: '2024-05-01', periodEnd: '2024-05-31' },
      { date: '2024-06-15', period: '2024-06', value: 11.5, provisional: false, periodStart: '2024-06-01', periodEnd: '2024-06-30' },
    ];
    const quarterly = [{ date: '2024-05-16', period: '2024-Q2', value: 11.27, provisional: false, periodStart: '2024-04-01', periodEnd: '2024-06-30' }];
    const r = renderLineChart(
      [{ key: 'series-1', label: 'EPA', points: quarterly }, { key: 'series-2', label: 'Eurostat', points: monthly }],
      { title: 'T', unit: '%' },
    );
    const june = r.hover.find((h) => h.date === '2024-06-15')!;
    expect(june.rows.map((x) => [x.label, x.period])).toEqual([['EPA', '2024-Q2'], ['Eurostat', '2024-06']]);
    const juneRow = r.table.find((h) => h.date === '2024-06-15')!;
    expect(juneRow.rows.map((x) => x.label)).toEqual(['Eurostat']);
  });

  test('si las etiquetas finales chocarían, se omiten (no se apilan)', () => {
    const close: ChartSeries[] = [
      { key: 'series-1', label: 'INE', points: pts([['2026-01-15', 5], ['2026-08-15', 10.18]]) },
      { key: 'series-2', label: 'Eurostat', points: pts([['2026-01-15', 5], ['2026-09-15', 10.3]]) },
    ];
    expect(renderLineChart(close, { title: 'T', unit: '%' }).svg).not.toContain('class="end-label"');
    const far: ChartSeries[] = [
      { key: 'series-1', label: 'A', points: pts([['2026-01-15', 0], ['2026-08-15', 2]]) },
      { key: 'series-2', label: 'B', points: pts([['2026-01-15', 0], ['2026-08-15', 10]]) },
    ];
    expect(renderLineChart(far, { title: 'T', unit: '%' }).svg.match(/class="end-label"/g)).toHaveLength(2);
  });

  test('el marcador del Gobierno solo aparece si se pasa una fecha (verificada)', () => {
    const s: ChartSeries[] = [{ key: 'series-1', label: 'A', points: pts([['2026-01-15', 1], ['2027-06-15', 2]]) }];
    expect(renderLineChart(s, { title: 'T', unit: '%' }).svg).not.toContain('class="marker"');
    expect(renderLineChart(s, { title: 'T', unit: '%', marker: { date: '2027-01-01', label: 'Toma de posesión' } }).svg).toContain('Toma de posesión');
  });
});
