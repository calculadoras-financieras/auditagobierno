// Lista las instrucciones («Mi criterio») que el propietario ha escrito en la bandeja de candidatos, con todas las
// frases de la misma medida, para que el asistente rehaga la propuesta. Solo lee: no cambia nada.
// Uso: npm run criteria -w @ag/commitments -- --target local|staging
import { dbFrom, parseArgs } from './common.ts';

const db = dbFrom(parseArgs(process.argv.slice(2)));
const notes = await db.query<{ id: string; party_id: string; page_number: number; measure: string | null; owner_note: string; owner_note_at: string; quote_text: string }>(
  `SELECT id, party_id, page_number, measure, owner_note, owner_note_at, quote_text FROM candidates
    WHERE owner_note IS NOT NULL AND status = 'pendiente' ORDER BY owner_note_at`,
);
if (!notes.length) console.log(`${db.label}: no hay instrucciones pendientes.`);
for (const n of notes) {
  console.log(`\n── ${n.party_id.toUpperCase()} · página ${n.page_number}${n.measure ? ` · medida ${n.measure}` : ''} · ${n.owner_note_at}`);
  console.log(`CRITERIO: ${n.owner_note}`);
  const same = await db.query<{ id: string; quote_text: string; triage: string | null; triage_note: string | null }>(
    n.measure
      ? `SELECT id, quote_text, triage, triage_note FROM candidates WHERE party_id = '${n.party_id}' AND measure = '${n.measure.replace(/'/g, '')}' AND status = 'pendiente'`
      : `SELECT id, quote_text, triage, triage_note FROM candidates WHERE id = '${n.id}'`,
  );
  for (const s of same) console.log(`  · [${s.triage ?? 'sin clasificar'}] «${s.quote_text}»${s.id === n.id ? '  ← (criterio aquí)' : ''}`);
}
