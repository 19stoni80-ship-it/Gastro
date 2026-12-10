import pg from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var __gastroPool: pg.Pool | undefined;
}

export const pool: pg.Pool =
  globalThis.__gastroPool ?? new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
if (process.env.NODE_ENV !== 'production') globalThis.__gastroPool = pool;

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params: unknown[] = []) {
  return pool.query<T>(text, params);
}

export async function one<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params: unknown[] = []) {
  const r = await pool.query<T>(text, params);
  return r.rows[0] ?? null;
}
