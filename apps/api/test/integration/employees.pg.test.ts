import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from '../../src/db/migrate.js';
import { seedRoot } from '../../src/db/seed-root.js';
import { PgEmployeeRepository } from '../../src/employees/pg-repository.js';

// These tests need a container runtime; where none is configured (no DOCKER_HOST, no local socket) they are skipped.
const hasContainerRuntime =
  Boolean(process.env.DOCKER_HOST) || existsSync('/var/run/docker.sock') || existsSync(`${homedir()}/.docker/run/docker.sock`);

let container: StartedPostgreSqlContainer;
let pool: pg.Pool;
let repo: PgEmployeeRepository;

beforeAll(async () => {
  if (!hasContainerRuntime) return;
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  pool = new pg.Pool({ connectionString: container.getConnectionUri() });
  await migrate(pool);
  repo = new PgEmployeeRepository(pool);
}, 120_000);

afterAll(async () => {
  await pool?.end();
  await container?.stop();
});

describe.skipIf(!hasContainerRuntime)('employees on Postgres', () => {
  it('applies the migration twice without error', async () => {
    expect(await migrate(pool)).toEqual([]);
  });

  it('keeps rows inserted before seed-root and seeds one root idempotently', async () => {
    const depts = await repo.listDepartments();
    const before = await pool.query(
      `INSERT INTO employees (name, work_email, job_title, department_id, start_date)
       VALUES ('Early Bird', 'early@example.com', 'Tester', $1, '2020-01-01') RETURNING id`,
      [depts[0].id],
    );
    await seedRoot(pool);
    await seedRoot(pool);
    expect(await repo.get(before.rows[0].id)).toMatchObject({ name: 'Early Bird' });
    const roots = await pool.query('SELECT 1 FROM employees WHERE manager_id IS NULL AND updated_by = $1', ['seed-root']);
    expect(roots.rowCount).toBe(1);
  });

  it('creates, reads, updates, finds duplicates and searches', async () => {
    const [root] = (await repo.list('Root employee'));
    const dept = (await repo.listDepartments()).find((d) => d.name === 'Finance')!;
    const created = await repo.create(
      { name: 'Priya Raman', workEmail: 'priya@example.com', workPhone: null, jobTitle: 'Analyst', departmentId: dept.id, managerId: root.id, startDate: '2023-03-06' },
      'actor-1',
    );
    expect(created.employeeNumber).toMatch(/^EMP-\d{4}$/);
    expect(created.managerName).toBe('Root employee');
    expect(created.startDate).toBe('2023-03-06');

    const updated = await repo.update(created.id, { jobTitle: 'Senior analyst' }, 'actor-2');
    expect(updated).toMatchObject({ jobTitle: 'Senior analyst', updatedBy: 'actor-2' });

    const byEmail = await repo.findDuplicate({ workEmail: 'PRIYA@example.com', name: 'x', startDate: '2000-01-01' });
    expect(byEmail?.id).toBe(created.id);
    const byName = await repo.findDuplicate({ workEmail: 'n@example.com', name: 'priya raman', startDate: '2023-03-06' });
    expect(byName?.id).toBe(created.id);
    expect(await repo.findDuplicate({ workEmail: 'priya@example.com', name: 'x', startDate: '2000-01-01', excludeId: created.id })).toBeNull();

    expect((await repo.list('priya')).map((e) => e.id)).toEqual([created.id]);
    expect((await repo.list(created.employeeNumber)).map((e) => e.id)).toEqual([created.id]);
    expect(await repo.list('100%')).toEqual([]);
    expect(await repo.list('_')).toEqual([]);
  });

  it('rejects a concurrent duplicate work email at the unique index', async () => {
    const [root] = await repo.list('Root employee');
    const dept = (await repo.listDepartments())[0];
    const make = (name: string) =>
      repo.create(
        { name, workEmail: 'Race@example.com', workPhone: null, jobTitle: 'T', departmentId: dept.id, managerId: root.id, startDate: '2022-02-02' },
        'actor',
      );
    const results = await Promise.allSettled([make('Racer One'), make('Racer Two')]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
  });
});
