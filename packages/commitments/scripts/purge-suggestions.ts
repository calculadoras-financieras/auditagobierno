// Tarea diaria: borra el correo y la huella de conexión de los mensajes del buzón cuyo plazo ha vencido (M-023).
// Uso: npm run purge-suggestions -w @ag/commitments -- --target local|staging
import { PURGE_SUGGESTIONS_SQL } from '../src/purge.ts';
import { dbFrom, parseArgs } from './common.ts';

const db = dbFrom(parseArgs(process.argv.slice(2)));
const [before] = await db.query<{ n: number }>(`SELECT COUNT(*) AS n FROM suggestions WHERE purge_after < strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AND (contact_email IS NOT NULL OR ip_hash IS NOT NULL)`);
await db.exec([PURGE_SUGGESTIONS_SQL]);
console.log(`${db.label}: datos personales borrados en ${before?.n ?? 0} mensaje(s) del buzón con el plazo vencido.`);
