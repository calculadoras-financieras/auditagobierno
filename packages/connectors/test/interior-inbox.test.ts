import { describe, expect, it } from 'vitest';
import { cleanName, corteFromName, findReport, nextStep, reportDue } from '../src/interior-inbox.ts';

const DIC = '24_informe_quincenal_acumulado_01-01_al_31-12-2026.pdf';
describe('Aviso mensual del informe de Interior', () => {
  it('pide el último fin de mes, también en enero y en marzo', () => {
    expect(reportDue('2027-01-04')).toBe('2026-12-31');
    expect(reportDue('2027-01-31')).toBe('2026-12-31');
    expect(reportDue('2027-03-01')).toBe('2027-02-28');
    expect(reportDue('2028-03-10')).toBe('2028-02-29');
  });
  it('reconoce el archivo del Ministerio y nada más', () => {
    expect(corteFromName(DIC)).toBe('2026-12-31');
    expect(corteFromName(DIC.replace('.pdf', ' (1).pdf'))).toBe('2026-12-31');
    expect(cleanName(DIC.replace('.pdf', ' (1).pdf'))).toBe(DIC);
    expect(corteFromName('factura_31-12-2026.pdf')).toBeNull();
    expect(corteFromName(`${DIC}.exe`)).toBeNull();
    expect(corteFromName(`${DIC}.crdownload`)).toBeNull();
    expect(findReport(['x.pdf', DIC.replace('31-12', '15-12')], '2026-12-31')).toBeNull();
    expect(findReport(['x.pdf', DIC], '2026-12-31')).toBe(DIC);
  });
  it('decide qué toca hoy', () => {
    const base = { corte: '2026-12-31', published: ['2026-11-30'], local: ['2026-11-30'], downloads: [] as string[] };
    expect(nextStep({ ...base, today: '2027-01-02' })).toBe('pronto');
    expect(nextStep({ ...base, today: '2027-01-03' })).toBe('falta');
    expect(nextStep({ ...base, today: '2027-01-02', downloads: [DIC] })).toBe('en_descargas');
    expect(nextStep({ ...base, today: '2027-01-05', local: ['2026-12-31'] })).toBe('por_publicar');
    expect(nextStep({ ...base, today: '2027-01-05', published: ['2026-12-31'] })).toBe('al_dia');
  });
});
