// Dibujos propios de línea, uno por área temática (decisión del propietario, 01-12-2026: «dibujos ahora, fotos después»).
// Hechos a mano para este proyecto: sin derechos de terceros, sin personas ni lugares reales, sin símbolos de partido.
// Lienzo de 120 × 120; trazo con el color actual (currentColor), sin relleno salvo detalles pequeños.

const ILLUSTRATIONS: Record<string, string> = {
  // Casa con tejado, chimenea, ventanas y puerta
  vivienda:
    '<path d="M16 62 60 24l44 38"/><path d="M28 52v48h64V52"/><path d="M52 100V76h16v24"/><rect x="35" y="62" width="11" height="11"/><rect x="74" y="62" width="11" height="11"/><path d="M80 41V28h9v21"/>',
  // Barras crecientes con línea de tendencia
  economia:
    '<path d="M18 100h86"/><rect x="26" y="70" width="14" height="30"/><rect x="50" y="56" width="14" height="44"/><rect x="74" y="40" width="14" height="60"/><path d="m22 56 22-14 20 8 32-26"/><path d="M84 24h12v12"/>',
  // Maletín
  empleo:
    '<rect x="18" y="42" width="84" height="56" rx="6"/><path d="M46 42v-8a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v8"/><path d="M18 64h84"/><rect x="53" y="58" width="14" height="12" rx="2"/>',
  // Corazón con pulso
  sanidad:
    '<path d="M60 98C24 76 14 50 28 36c11-11 26-6 32 6 6-12 21-17 32-6 14 14 4 40-32 62Z"/><path d="M24 64h20l7-12 9 24 8-18 5 6h23"/>',
  // Libro abierto
  educacion:
    '<path d="M60 38c-13-9-28-10-42-6v62c14-4 29-3 42 6 13-9 28-10 42-6V32c-14-4-29-3-42 6Z"/><path d="M60 38v62"/><path d="M28 48c8-1 16 0 22 3M28 60c8-1 16 0 22 3M70 51c6-3 14-4 22-3M70 63c6-3 14-4 22-3"/>',
  // Moneda con el símbolo del euro y reloj de arena pequeño (tiempo)
  pensiones:
    '<circle cx="54" cy="60" r="34"/><circle cx="54" cy="60" r="26"/><path d="M66 48c-5-6-17-6-21 4-3 8 1 19 10 20 5 1 9-1 11-4"/><path d="M38 56h20M38 65h18"/><path d="M92 82h16M92 108h16M94 82c0 8 12 10 12 13s-12 5-12 13M106 82c0 8-12 10-12 13s12 5 12 13"/>',
  // Dos personas y un corazón
  'servicios-sociales':
    '<circle cx="40" cy="48" r="11"/><path d="M20 98c0-22 40-22 40 0"/><circle cx="80" cy="48" r="11"/><path d="M60 98c0-22 40-22 40 0"/><path d="M60 34c-6-8-16-2-12 5l12 11 12-11c4-7-6-13-12-5Z"/>',
  // Frontera (línea discontinua) cruzada por dos flechas en sentidos opuestos
  inmigracion:
    '<path d="M60 16v88" stroke-dasharray="6 6"/><path d="M22 48h68"/><path d="m80 38 10 10-10 10"/><path d="M98 76H30"/><path d="M40 66 30 76l10 10"/>',
  // Candado
  seguridad:
    '<rect x="28" y="54" width="64" height="48" rx="6"/><path d="M40 54V40a20 20 0 0 1 40 0v14"/><circle cx="60" cy="74" r="6"/><path d="M60 80v10"/>',
  // Radar
  defensa:
    '<path d="M16 100h88"/><path d="M24 100a36 36 0 0 1 72 0"/><path d="M38 100a22 22 0 0 1 44 0"/><path d="M52 100a8 8 0 0 1 16 0"/><path d="m60 100 26-44"/><circle cx="78" cy="78" r="2.5"/>',
  // Globo terráqueo
  'politica-exterior':
    '<circle cx="60" cy="60" r="40"/><ellipse cx="60" cy="60" rx="17" ry="40"/><path d="M20 60h80M26 40h68M26 80h68"/>',
  // Balanza
  justicia:
    '<path d="M60 24v72M40 98h40M26 38h68"/><circle cx="60" cy="24" r="4"/><path d="M26 38 14 66h24L26 38ZM94 38 82 66h24L94 38Z"/><path d="M14 66a12 6 0 0 0 24 0M82 66a12 6 0 0 0 24 0"/>',
  // Edificio con columnas (genérico, sin escudos)
  'administracion-publica':
    '<path d="M16 44 60 20l44 24Z"/><path d="M22 44h76M22 98h76M16 104h88"/><path d="M32 52v38M50 52v38M70 52v38M88 52v38"/>',
  // Documento con el signo de porcentaje
  fiscalidad:
    '<path d="M30 16h44l18 18v70H30Z"/><path d="M74 16v18h18"/><circle cx="50" cy="58" r="6"/><circle cx="72" cy="82" r="6"/><path d="M76 54 46 86"/>',
  // Rayo
  energia: '<path d="M68 14 34 66h26l-8 40 36-54H62Z"/>',
  // Hoja
  'medio-ambiente': '<path d="M26 94c0-44 28-70 72-70 0 44-26 70-72 70Z"/><path d="M26 94 78 42"/><path d="M50 70h16M60 58v-14"/>',
  // Tren de frente
  transporte:
    '<rect x="32" y="18" width="56" height="70" rx="12"/><path d="M32 56h56"/><rect x="42" y="28" width="36" height="20" rx="3"/><circle cx="46" cy="72" r="4"/><circle cx="74" cy="72" r="4"/><path d="m44 88-10 16M76 88l10 16M38 98h44"/>',
  // Espiga de trigo
  agricultura:
    '<path d="M60 104V30"/><path d="M60 40c-10-4-14-12-14-20 10 2 14 10 14 20ZM60 40c10-4 14-12 14-20-10 2-14 10-14 20Z"/><path d="M60 60c-10-4-14-12-14-20 10 2 14 10 14 20ZM60 60c10-4 14-12 14-20-10 2-14 10-14 20Z"/><path d="M60 80c-10-4-14-12-14-20 10 2 14 10 14 20ZM60 80c10-4 14-12 14-20-10 2-14 10-14 20Z"/>',
  // Fábrica con chimenea
  industria:
    '<path d="M16 100V60l22 12V60l22 12V60l22 12V30h14v70Z"/><path d="M12 100h96"/><rect x="26" y="82" width="10" height="8"/><rect x="48" y="82" width="10" height="8"/><rect x="70" y="82" width="10" height="8"/><path d="M84 22c4-6 10-6 14-2"/>',
  // Matraz de laboratorio
  'ciencia-tecnologia':
    '<path d="M50 18h20M54 18v34L30 94c-3 6 1 10 6 10h48c5 0 9-4 6-10L66 52V18"/><path d="M38 80h44"/><circle cx="54" cy="90" r="3"/><circle cx="68" cy="88" r="2"/>',
  // Paleta de pintor
  cultura:
    '<path d="M60 22C32 22 18 44 22 66c4 22 26 32 36 22 8-8 14-2 22 4 12 8 24-4 24-22 0-26-20-48-44-48Z"/><circle cx="44" cy="50" r="5"/><circle cx="62" cy="40" r="5"/><circle cx="80" cy="52" r="5"/><circle cx="44" cy="72" r="5"/>',
  // Signo igual dentro de un círculo
  igualdad: '<circle cx="60" cy="60" r="40"/><path d="M40 50h40M40 70h40"/>',
  // Persona adulta y niña de la mano
  'familia-natalidad':
    '<circle cx="44" cy="34" r="11"/><path d="M28 104V70c0-12 32-12 32 0v34"/><circle cx="82" cy="58" r="8"/><path d="M70 104V82c0-9 24-9 24 0v22"/><path d="M60 76h10"/>',
  // Marcador de mapa
  'politica-territorial':
    '<path d="M60 104S30 72 30 50a30 30 0 0 1 60 0c0 22-30 54-30 54Z"/><circle cx="60" cy="50" r="10"/><path d="M20 108h80"/>',
  // Círculo de doce puntos
  'union-europea': Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `<circle cx="${(60 + 34 * Math.sin(a)).toFixed(1)}" cy="${(60 - 34 * Math.cos(a)).toFixed(1)}" r="4"/>`;
  }).join(''),
  // Cuadrícula de cuatro bloques
  otros: '<rect x="22" y="22" width="32" height="32" rx="4"/><rect x="66" y="22" width="32" height="32" rx="4"/><rect x="22" y="66" width="32" height="32" rx="4"/><rect x="66" y="66" width="32" height="32" rx="4"/>',
};

/** Dibujo de un área temática (o el genérico si no hay uno propio). */
export function illustrationFor(categoryId: string | null | undefined): string {
  return ILLUSTRATIONS[categoryId ?? ''] ?? ILLUSTRATIONS['otros']!;
}

export const ILLUSTRATED_CATEGORIES = Object.keys(ILLUSTRATIONS);
