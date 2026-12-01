// Datos del titular para los textos legales (decisión M-022). Se rellenan cuando el propietario los facilite, antes de
// abrir la web al público (Fase 18). Mientras estén vacíos, las páginas muestran un hueco visible: nunca se inventan.
export const OWNER = {
  name: '' as string, // nombre y apellidos del titular (persona física, M-010)
  email: '' as string, // correo de contacto público de la web
};

export const LEGAL_DRAFT = true; // borrador hasta la revisión profesional prevista antes de la Fase 18 (docs/08-legal.md)

export const filled = (v: string, label: string) => v || `[pendiente: ${label}]`;
