// Crea las imágenes de vista previa de los enlaces (public/og/*.png): una por partido y estado, más una por partido.
// Solo hace falta repetirlo si cambian los nombres o colores de los estados.   Uso: node apps/web/scripts/og-images.ts
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { bandColor, partyThe, simpleIcon, simpleLabel, whoPromised } from '../src/lib/simple-status.ts';
import { STATUS_ORDER } from '../src/lib/status-style.ts';
import { ogFor, OG_PARTIES } from '../src/lib/og.ts';

const PUBLIC = fileURLToPath(new URL('../public', import.meta.url));
mkdirSync(`${PUBLIC}/og`, { recursive: true });
const T = (y: number, size: number, s: string, fill = '#f3f2ee', extra = '') => `<text x="600" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}" ${extra}>${s}</text>`;
const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="'Segoe UI', Roboto, Arial, sans-serif"><rect width="1200" height="630" fill="#111316"/>${body}`
  + `<text x="600" y="548" text-anchor="middle" font-size="44" font-weight="700" fill="#f3f2ee">Revisando <tspan fill="#a9bfd4">Promesas</tspan></text>`
  + '<text x="600" y="592" text-anchor="middle" font-size="24" fill="#b9bbbe">Iniciativa independiente y no gubernamental</text></svg>');
const save = (path: string, body: string) => sharp(svg(body)).png({ palette: true, compressionLevel: 9 }).toFile(PUBLIC + path);
let n = 0;
for (const parties of OG_PARTIES) {
  for (const s of STATUS_ORDER) for (const governing of s === 'no_evaluable' ? [true, false] : [true]) {
    const label = simpleLabel(s, governing).toUpperCase();
    await save(ogFor.promise(parties, s, governing), T(130, 72, `${whoPromised(parties)}…`)
      + `<rect x="80" y="200" width="1040" height="240" rx="24" fill="${bandColor(s)}"/>`
      + `<g transform="translate(${600 - label.length * 37 - 100} 250) scale(5.8)" fill="none" stroke="#fff" color="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${simpleIcon(s, governing)}</g>`
      + `<text x="670" y="362" text-anchor="middle" font-size="118" font-weight="800" fill="#fff">${label}</text>`);
    n++;
  }
}
for (const p of OG_PARTIES.filter((x) => !x.includes(','))) { await save(ogFor.party(p), T(270, 110, `¿Cumple ${partyThe(p)}`) + T(400, 110, 'lo que prometió?')); n++; }
console.log(`${n} imágenes en public/og`);
