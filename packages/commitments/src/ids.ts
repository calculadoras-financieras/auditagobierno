/** Id interno de un compromiso y de sus declaraciones (estables entre importaciones). */
export const commitmentId = (codigo: string) => codigo.toLowerCase();
export const statementId = (codigo: string, sid: string) => `${codigo.toLowerCase()}--${sid}`;
