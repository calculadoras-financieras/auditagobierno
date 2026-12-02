// Datos del titular para los textos legales (decisión M-022). Se rellenan cuando el propietario los facilite, antes de
// abrir la web al público (Fase 18; tarea del panel «datos-titular»). Mientras estén vacíos, las páginas muestran un
// hueco visible: nunca se inventan.
export const OWNER = {
  name: '' as string, // nombre y apellidos del titular (persona física, M-010)
  nif: '' as string, // NIF: la LSSI-CE lo pide si se realiza una actividad económica; la revisión legal dirá si hace falta
  email: '' as string, // correo de contacto público de la web
  funding: '' as string, // cómo se financia la web (lo redacta el propietario; se muestra en Preguntas frecuentes y Prensa)
};

export const LEGAL_DRAFT = true; // borrador hasta la revisión profesional prevista antes de la Fase 18 (docs/08-legal.md)
export const LEGAL_UPDATED = '2 de diciembre de 2026'; // cambiar cada vez que se modifique el aviso legal o la privacidad

export const filled = (v: string, label: string) => v || `[pendiente: ${label}]`;
