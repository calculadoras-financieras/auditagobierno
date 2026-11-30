// Comprueba que el vocabulario de TypeScript y las restricciones de la base de datos no se desincronizan.
import { describe, expect, test } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COMMITMENT_ORIGINS, COMMITMENT_TYPES, EVALUATION_STATUSES, EVALUATION_STATUS_INFO, EVIDENCE_KINDS,
  PERIODICITIES, STATEMENT_KINDS, USER_ROLES, WORKFLOW_STATUSES,
} from '../src/index.ts';

const migrationsDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'db', 'migrations');
const sql = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => readFileSync(join(migrationsDir, f), 'utf8')).join('\n');

/** Extrae los valores de `CHECK (columna IN ('a', 'b', …))` en una tabla concreta. */
function checkValues(table: string, column: string): string[] {
  const tableMatch = new RegExp(`CREATE TABLE ${table} \\(([\\s\\S]*?)\\n\\);`).exec(sql);
  if (!tableMatch?.[1]) throw new Error(`Tabla ${table} no encontrada`);
  const colMatch = new RegExp(`CHECK \\(${column} IN \\(([^)]*)\\)`).exec(tableMatch[1]);
  if (!colMatch?.[1]) throw new Error(`CHECK de ${table}.${column} no encontrado`);
  return [...colMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1] as string);
}

describe('El vocabulario coincide con la base de datos', () => {
  test.each([
    ['commitments', 'workflow_status', WORKFLOW_STATUSES],
    ['commitments', 'origin', COMMITMENT_ORIGINS],
    ['commitments', 'commitment_type', COMMITMENT_TYPES],
    ['commitments', 'evaluation_status', EVALUATION_STATUSES],
    ['evaluations', 'status', EVALUATION_STATUSES],
    ['methodologies', 'commitment_type', COMMITMENT_TYPES],
    ['statements', 'statement_kind', STATEMENT_KINDS],
    ['candidates', 'proposed_kind', STATEMENT_KINDS],
    ['evidences', 'kind', EVIDENCE_KINDS],
    ['indicators', 'periodicity', PERIODICITIES],
    ['users', 'role', USER_ROLES],
  ] as const)('%s.%s', (table, column, values) => {
    expect(checkValues(table, column)).toEqual([...values]);
  });

  test('cada estado de cumplimiento tiene nombre y explicación pública', () => {
    for (const s of EVALUATION_STATUSES) {
      expect(EVALUATION_STATUS_INFO[s].label.length).toBeGreaterThan(0);
      expect(EVALUATION_STATUS_INFO[s].description.length).toBeGreaterThan(20);
    }
  });
});
