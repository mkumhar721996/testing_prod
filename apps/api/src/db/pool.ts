import pg from 'pg';

let pool: pg.Pool | undefined;

/** Lazily created pool; pg connects only on the first query. */
export function getPool(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL });
  return pool;
}
