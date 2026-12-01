// Cabeceras de seguridad para TODAS las respuestas (Fase 17). La CSP de scripts y estilos (con las huellas de cada
// página) la genera Astro como cabecera; aquí se añade una segunda política para marcos, base y formularios, y el
// resto de cabeceras habituales. Las dos políticas se aplican a la vez (el navegador exige cumplir ambas).
export const SECURITY_HEADERS: Record<string, string> = {
  'content-security-policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self' https://*.cloudflareaccess.com",
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'cross-origin-opener-policy': 'same-origin',
  'strict-transport-security': 'max-age=31536000',
};

/** Añade las cabeceras sin pisar la CSP que genera Astro: si ya hay una, la nuestra se suma como segunda política. */
export function applySecurityHeaders(headers: Headers): void {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    const prev = k === 'content-security-policy' ? headers.get(k) : null;
    headers.set(k, prev ? `${prev}, ${v}` : v);
  }
}
