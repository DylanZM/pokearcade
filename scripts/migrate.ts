/**
 * Applies db/schema.sql to the Postgres database in DATABASE_URL.
 * Usage: bun run db:migrate
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is not set. Add it to .env or export it first.');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  max: 1,
  connectionTimeoutMillis: 15_000,
});

try {
  const schema = await readFile(join(import.meta.dir, '..', 'db', 'schema.sql'), 'utf8');
  await pool.query(schema);
  console.log('Database schema is up to date.');
} catch (error) {
  console.error('Could not apply the database schema:', error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
