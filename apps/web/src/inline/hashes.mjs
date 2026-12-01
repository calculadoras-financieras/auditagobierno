// Huellas (SHA-256) de los scripts en línea propios, para la política de seguridad de contenidos (CSP).
// El navegador solo ejecuta un script en línea si su contenido coincide EXACTAMENTE con una huella permitida.
// Se calculan al compilar a partir de los mismos ficheros que se insertan en la página: no hay que mantenerlas a mano.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const INLINE_SCRIPTS = ['theme-init.js', 'theme-toggle.js'];

export function inlineScriptHashes() {
  return INLINE_SCRIPTS.map((f) => {
    const code = readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');
    return `sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}`;
  });
}
