// Da de alta un usuario del panel (revisor, editor o admin).
// Uso: npm run add-user -w @ag/indicators -- --target staging --id u-propietario --name "Nombre" --email correo --role admin
import { WranglerDb } from '../src/db.ts';
import { insertSql } from '../src/sql.ts';
import { parseArgs, targetFrom } from './args.ts';

const args = parseArgs(process.argv.slice(2));
const db = new WranglerDb(targetFrom(args));
const [id, name, email, role] = ['id', 'name', 'email', 'role'].map((k) => args.get(k));
if (!id || !name || !email || !role) throw new Error('Faltan --id, --name, --email o --role');
if (!['revisor', 'editor', 'admin'].includes(role)) throw new Error('--role debe ser revisor, editor o admin');
await db.exec([
  insertSql('users', { id, name, email, role }),
  insertSql('audit_log', { actor: 'system:alta-usuario', action: 'crear_usuario', entity: 'users', entity_id: id, note: `rol ${role}` }),
]);
console.log(`${db.label}: usuario ${id} creado con rol ${role}`);
