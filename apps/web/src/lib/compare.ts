// Comparador PP–Vox (Fase 12, módulo M9).
// Reglas (docs/01-requisitos.md RF-9.1 y RF-9.2; metodología §atribución):
// - Solo se presentan como «de los dos» los compromisos COMPARTIDOS: cada partido lo prometió por separado, con su propia
//   fuente, y una persona confirmó la equivalencia al aprobarlo. Nunca se agrupan automáticamente dos compromisos parecidos.
// - Estar en la misma fila (misma área) NO significa que dos compromisos sean equivalentes.
// - No se calcula ninguna puntuación ni clasificación entre partidos.
import { countByStatus } from './status-style.ts';

export interface ComparableItem {
  id: string;
  category_id: string;
  parties: string; // siglas separadas por comas
  evaluation_status: string;
  responsibility: string;
}

export interface CompareRow<T> {
  categoryId: string;
  categoryName: string;
  byParty: Record<string, T[]>; // compromisos de un solo partido
  shared: T[]; // compromisos compartidos (equivalencia confirmada por una persona)
}

export const partiesOf = (i: { parties: string }) => i.parties.split(',').map((p) => p.trim()).filter(Boolean);

/** Partidos presentes, en orden alfabético (sin ningún orden de preferencia). */
export function partyList(items: ComparableItem[]): string[] {
  return [...new Set(items.flatMap(partiesOf))].sort((a, b) => a.localeCompare(b, 'es'));
}

export function compareRows<T extends ComparableItem>(items: T[], categories: { id: string; name: string }[]): CompareRow<T>[] {
  const parties = partyList(items);
  return categories
    .map((cat) => {
      const inCat = items.filter((i) => i.category_id === cat.id);
      const byParty = Object.fromEntries(parties.map((p) => [p, inCat.filter((i) => { const ps = partiesOf(i); return ps.length === 1 && ps[0] === p; })]));
      return { categoryId: cat.id, categoryName: cat.name, byParty, shared: inCat.filter((i) => partiesOf(i).length > 1) };
    })
    .filter((r) => r.shared.length > 0 || Object.values(r.byParty).some((l) => l.length > 0));
}

/** Resumen por partido: todos los compromisos en los que participa (propios + compartidos) y su reparto por estado. */
export function partySummary(items: ComparableItem[]) {
  return partyList(items).map((p) => {
    const mine = items.filter((i) => partiesOf(i).includes(p));
    return {
      party: p,
      total: mine.length,
      own: mine.filter((i) => partiesOf(i).length === 1).length,
      shared: mine.filter((i) => partiesOf(i).length > 1).length,
      areas: new Set(mine.map((i) => i.category_id)).size,
      counts: countByStatus(mine),
    };
  });
}
