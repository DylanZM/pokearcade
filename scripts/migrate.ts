/**
 * Applies db/schema.sql and any SQL migrations to the Postgres database in
 * DATABASE_URL. Usage: bun run db:migrate
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is not set. Add it to .env or export it first.');
  process.exit(1);
}

const root = join(import.meta.dir, '..');
const schemaPath = join(root, 'db', 'schema.sql');
const migrationsDir = join(root, 'db', 'migrations');

const pool = new Pool({
  connectionString,
  max: 1,
  connectionTimeoutMillis: 15_000,
});

try {
  const schema = await readFile(schemaPath, 'utf8');
  await pool.query(schema);

  const migrationFiles = (await readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of migrationFiles) {
    const sql = await readFile(join(migrationsDir, file), 'utf8');
    await pool.query(sql);
  }

  // Re-apply the schema so indexes and tables rebuilt by migrations exist.
  await pool.query(schema);
  console.log('Database schema is up to date.');
} catch (error) {
  console.error('Could not apply the database schema:', error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
