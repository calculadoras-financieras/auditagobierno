// /.well-known/security.txt (RFC 9116): dice a quien encuentre un fallo de seguridad cómo avisar en privado.
// El aviso privado de GitHub («Report a vulnerability») lo activa el propietario (tarea del panel «seguridad-github»).
// La fecha de caducidad es obligatoria y no puede pasar de un año: una prueba falla 30 días antes para renovarla.
export const SECURITY_TXT_EXPIRES = '2027-11-30T23:00:00.000Z';
export const REPO_URL = 'https://github.com/calculadoras-financieras/auditagobierno';

export function securityTxt(origin: string): string {
  return [
    `Contact: ${REPO_URL}/security/advisories/new`,
    `Contact: ${origin}/buzon`,
    `Expires: ${SECURITY_TXT_EXPIRES}`,
    'Preferred-Languages: es, en',
    `Canonical: ${origin}/.well-known/security.txt`,
    `Policy: ${REPO_URL}/blob/main/SECURITY.md`,
    '',
  ].join('\n');
}
