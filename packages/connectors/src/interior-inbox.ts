// Aviso mensual del informe de Interior en el PC del propietario: qué informe toca y cuál de los archivos de Descargas es.
// Solo funciones sin efectos (se prueban en test/interior-inbox.test.ts). El programa es scripts/interior-pc.ts.

/** Último fin de mes ya pasado (AAAA-MM-DD): el informe que toca tener. */
export function reportDue(today: string): string {
  const [y, m] = today.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10);
}

/** Fecha final según el nombre del Ministerio («…_al_31-12-2026.pdf», también «… (1).pdf»); null si no es un informe. */
export function corteFromName(name: string): string | null {
  const m = /informe[_ ]quincenal[_ ]acumulado[_ ]01-01[_ ]al[_ ](\d{2})-(\d{2})-(\d{4})(?: ?\(\d+\))?\.pdf$/i.exec(name);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

/** Nombre original, sin el «(1)» que añade el navegador si se descarga dos veces. */
export const cleanName = (name: string) => name.replace(/ ?\(\d+\)(?=\.pdf$)/i, '');

/** El archivo de Descargas que corresponde al informe que toca. */
export const findReport = (names: string[], corte: string): string | null => names.filter((n) => corteFromName(n) === corte).sort()[0] ?? null;

export type Estado = 'al_dia' | 'por_publicar' | 'en_descargas' | 'falta' | 'pronto';
/** Qué toca hacer hoy. Hasta el día 3 no se avisa de que falta: el informe tarda unos días en salir. */
export function nextStep(o: { today: string; corte: string; published: string[]; local: string[]; downloads: string[] }): Estado {
  if (o.published.includes(o.corte)) return 'al_dia';
  if (o.local.includes(o.corte)) return 'por_publicar';
  if (findReport(o.downloads, o.corte)) return 'en_descargas';
  return Number(o.today.slice(8, 10)) < 3 ? 'pronto' : 'falta';
}
