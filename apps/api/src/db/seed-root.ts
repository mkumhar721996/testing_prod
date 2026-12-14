import { fileURLToPath } from 'node:url';
import type pg from 'pg';

export const ROOT_EMAIL = 'root@example.com';

/** Idempotently create the first, manager-less employee so a first real record has a manager to pick. */
export async function seedRoot(pool: pg.Pool): Promise<void> {
  await pool.query(
    `INSERT INTO employees (name, work_email, job_title, department_id, start_date, updated_by)
     SELECT 'Root employee', $1, 'Founder', d.id, CURRENT_DATE, 'seed-root'
     FROM departments d WHERE d.name = 'People'
     ON CONFLICT DO NOTHING`,
    [ROOT_EMAIL],
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { getPool } = await import('./pool.js');
  const pool = getPool();
  await seedRoot(pool);
  console.log('Root employee ensured');
  await pool.end();
}
