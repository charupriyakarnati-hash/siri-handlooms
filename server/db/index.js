import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { config } from '../config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const PGLITE_DATA_DIR = path.join(__dirname, '..', 'data', 'pgdata');

let mode = null; // 'pg' | 'pglite'
let pool = null;
let pglite = null;
let initPromise = null;

export function getDbMode() {
  return mode || (config.databaseUrl ? 'pg' : 'pglite');
}

export async function initDb() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');

    if (config.databaseUrl) {
      if (config.databaseUrl.includes('[YOUR-DATABASE-PASSWORD]')) {
        throw new Error(
          'DATABASE_URL still contains the [YOUR-DATABASE-PASSWORD] placeholder. Replace it in .env with your real Supabase database password.'
        );
      }
      mode = 'pg';
      const isLocal =
        config.databaseUrl.includes('localhost') ||
        config.databaseUrl.includes('127.0.0.1');
      const needsSsl =
        !isLocal ||
        config.databaseUrl.includes('supabase.co') ||
        config.databaseUrl.includes('supabase.com') ||
        config.databaseUrl.includes('sslmode=require');

      pool = new pg.Pool({
        connectionString: config.databaseUrl,
        ssl: needsSsl ? { rejectUnauthorized: false } : false,
        max: 15,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
      });
      await pool.query('SELECT 1');
      await pool.query(schemaSql);
      console.log('[DB] Connected to external PostgreSQL database' + (needsSsl ? ' (SSL enabled)' : ''));
    } else {
      mode = 'pglite';
      fs.mkdirSync(PGLITE_DATA_DIR, { recursive: true });
      pglite = new PGlite(PGLITE_DATA_DIR);
      await pglite.waitReady;
      await pglite.exec(schemaSql);
      console.log(`[DB] Running embedded PostgreSQL (PGlite) at ${PGLITE_DATA_DIR}`);
    }
  })();

  return initPromise;
}

export async function query(text, params = []) {
  await initDb();
  if (mode === 'pg') {
    return pool.query(text, params);
  }
  return pglite.query(text, params);
}

/**
 * Executes a callback inside an ACID PostgreSQL transaction.
 * Automatically COMMITs on success and ROLLBACKs on any thrown error.
 */
export async function withTransaction(fn) {
  await initDb();
  if (mode === 'pg') {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn({
        query: (text, params = []) => client.query(text, params),
      });
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  return pglite.transaction(async (tx) => {
    return fn({
      query: (text, params = []) => tx.query(text, params),
    });
  });
}

export async function closeDb() {
  if (pool) {
    await pool.end();
    pool = null;
  }
  if (pglite) {
    await pglite.close();
    pglite = null;
  }
  initPromise = null;
}
