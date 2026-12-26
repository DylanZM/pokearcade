import { Pool } from 'pg';
import { readServerEnv } from './env';

const POOL_KEY = Symbol.for('pokearcade.pgPool');

type PoolHolder = {
  pool?: Pool;
  url?: string;
};

function holder(): PoolHolder {
  const scope = globalThis as typeof globalThis & { [POOL_KEY]?: PoolHolder };
  if (!scope[POOL_KEY]) scope[POOL_KEY] = {};
  return scope[POOL_KEY];
}

/** Postgres connection string, or null when the database is not configured. */
export function databaseUrl(): string | null {
  return readServerEnv('DATABASE_URL') ?? null;
}

export function isDatabaseConfigured(): boolean {
  return databaseUrl() !== null;
}

/**
 * Shared Postgres pool. Reused across requests (and across Vite HMR reloads via
 * globalThis) so serverless invocations do not open a new pool each time.
 */
export function getPool(): Pool {
  const url = databaseUrl();
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }

  const state = holder();
  if (!state.pool || state.url !== url) {
    const pool = new Pool({
      connectionString: url,
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (error) => {
      console.error('[pokearcade] Postgres pool error', error);
    });
    state.pool = pool;
    state.url = url;
  }

  return state.pool;
}
