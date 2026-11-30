// Prueba en vivo de los conectores contra las APIs oficiales (no forma parte de las pruebas automáticas).
// Uso (desde la raíz):  npm run smoke -w @ag/connectors
// No escribe nada en la base de datos: solo muestra lo que se obtendría.
import { CATALOG, fetchBoeSumario, fetchCatalogEntry } from '../src/index.ts';

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
let failures = 0;

for (const entry of CATALOG) {
  try {
    const r = await fetchCatalogEntry(entry, 3);
    const obs = r.observations.map((o) => `${o.period}=${o.valueOriginal} (${o.dataStatus})`).join(' · ');
    console.log(`✔ ${entry.id} [${r.sourceSeriesCode}] ${r.unit}\n    ${obs || 'sin observaciones'}`);
  } catch (err) {
    failures++;
    console.log(`✘ ${entry.id}: ${err instanceof Error ? err.message : String(err)}`);
  }
  await pause(1500); // cortesía con los servidores
}

for (const day of ['2026-11-28', '2026-11-29']) {
  try {
    const s = await fetchBoeSumario(day);
    console.log(s ? `✔ BOE ${day}: nº ${s.numero}, ${s.items.length} disposiciones` : `✔ BOE ${day}: no hay BOE ese día`);
  } catch (err) {
    failures++;
    console.log(`✘ BOE ${day}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

if (failures) {
  console.log(`\n${failures} fallo(s).`);
  process.exitCode = 1;
}
