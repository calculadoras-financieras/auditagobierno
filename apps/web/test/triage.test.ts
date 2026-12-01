// Preselección del asistente en la bandeja (M-025/M-026). Datos FICTICIOS, solo aquí.
import { describe, expect, test } from 'vitest';
import { groupTriage, preparedCodes, type CandidateGroup, type CandidateRow } from '../src/lib/candidates-review.ts';

const row = (triage: CandidateRow['triage'], code: string | null = null, note: string | null = null) =>
  ({ id: Math.random().toString(16), triage, triage_code: code, triage_note: note }) as unknown as CandidateRow;
const group = (...items: CandidateRow[]) => ({ items, headline: items[0] }) as unknown as CandidateGroup;

describe('estado de preselección de una medida', () => {
  test('una sola frase dudosa hace dudosa la medida', () => {
    expect(groupTriage(group(row('clara', 'PP-VIV-0003'), row('dudosa', null, 'Plazo poco claro')))).toBe('dudosa');
  });
  test('con alguna frase clara: ficha preparada (las vagas de la misma medida van como contexto)', () => {
    const g = group(row('clara', 'PP-VIV-0003'), row('vaga', 'PP-VIV-0003'));
    expect(groupTriage(g)).toBe('preparada');
    expect(preparedCodes(g)).toEqual(['PP-VIV-0003']);
  });
  test('solo vagas: contexto de otra ficha, o propuesta de descarte si no hay ficha', () => {
    expect(groupTriage(group(row('vaga', 'PP-VIV-0001')))).toBe('preparada');
    expect(groupTriage(group(row('vaga', null, 'Intención sin objetivo')))).toBe('vaga');
  });
  test('sin preseleccionar', () => {
    expect(groupTriage(group(row(null), row('vaga', null, 'x')))).toBe('sin_preseleccion');
  });
});
