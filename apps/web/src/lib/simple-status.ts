// Palabras sencillas para la vista principal y las imágenes que se comparten. Es SOLO presentación: el estado oficial de
// cada promesa y sus criterios (docs/04-metodologia.md) no cambian, y la ficha muestra siempre el nombre completo.
import type { EvaluationStatus } from '@ag/core';
import { STATUS_ORDER, statusIcon } from './status-style.ts';

interface Simple { one: string; many: string; /** Color de la banda con letra blanca (contraste ≥ 4,5:1; lo comprueba una prueba). */ band: string }
export const SIMPLE: Record<EvaluationStatus, Simple> = {
  cumplido: { one: 'Cumplida', many: 'cumplidas', band: '#0a7a0a' },
  parcialmente_cumplido: { one: 'A medias', many: 'a medias', band: '#56740f' },
  en_ejecucion: { one: 'En marcha', many: 'en marcha', band: '#1b7280' },
  // «Pendiente», no «Sin avances»: por definición el plazo no ha vencido y no debe leerse como un fallo (M-039).
  sin_avances_acreditados: { one: 'Pendiente', many: 'pendientes', band: '#64676c' },
  incumplido: { one: 'Incumplida', many: 'incumplidas', band: '#c22f2f' },
  suspendido_retirado: { one: 'Retirada', many: 'retiradas', band: '#a8481c' },
  modificado: { one: 'Cambiada', many: 'cambiadas', band: '#7a682b' },
  no_evaluable: { one: 'Sin evaluar', many: 'sin evaluar', band: '#4d545d' },
};
const known = (s: string): EvaluationStatus => (STATUS_ORDER.includes(s as EvaluationStatus) ? (s as EvaluationStatus) : 'no_evaluable');

/** `governing`: ya hay toma de posesión. Antes de ella, lo no evaluable se llama «Por empezar»: el plazo no ha empezado. */
export function simpleLabel(status: string, governing: boolean): string {
  const s = known(status);
  return s === 'no_evaluable' && !governing ? 'Por empezar' : SIMPLE[s].one;
}
export function simplePlural(status: string, governing: boolean): string {
  const s = known(status);
  return s === 'no_evaluable' && !governing ? 'por empezar' : SIMPLE[s].many;
}
export const bandColor = (status: string) => SIMPLE[known(status)].band;

/** Estados que se enseñan siempre como cifra grande (aunque sean 0): lo que todo el mundo quiere saber. */
export const HEADLINE_STATUSES: EvaluationStatus[] = ['cumplido', 'en_ejecucion', 'sin_avances_acreditados', 'incumplido'];

const CLOCK = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>';
/** Icono de la vista sencilla: antes de haber Gobierno, un reloj (no una interrogación). */
export const simpleIcon = (status: string, governing: boolean) => (known(status) === 'no_evaluable' && !governing ? CLOCK : statusIcon(status));

/** Nombre del partido tal como se dice en una frase. */
const PARTY: Record<string, { name: string; the: string }> = { PP: { name: 'PP', the: 'el PP' }, VOX: { name: 'Vox', the: 'Vox' } };
export const partyName = (acronym: string) => PARTY[acronym]?.name ?? acronym;
export const partyThe = (acronym: string) => PARTY[acronym]?.the ?? acronym;
export const joinY = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} y ${list.at(-1)}`);
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «El PP prometió» / «El PP y Vox prometieron». */
export function whoPromised(parties: string): string {
  const list = parties.split(',').map((p) => p.trim()).filter(Boolean);
  return `${capital(joinY(list.map(partyThe)))} ${list.length > 1 ? 'prometieron' : 'prometió'}`;
}
