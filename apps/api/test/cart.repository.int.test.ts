import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgCartRepository } from '../src/cart/repository.js';
import { migrate, migrationsDir } from '../src/db/migrate.js';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

let container: StartedPostgreSqlContainer;
let pool: pg.Pool;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  pool = new pg.Pool({ connectionString: container.getConnectionUri() });
  await migrate(pool);
}, 120_000);

afterAll(async () => {
  await pool?.end();
  await container?.stop();
});

describe('pg cart repository', () => {
  it('AC4: a new pool (sign-out/sign-in, restart) sees the same items and quantities', async () => {
    const repo1 = createPgCartRepository(pool);
    await repo1.add('c1', 'm1', 2, 500);
    await repo1.add('c1', 'm2', 1, 300);
    const pool2 = new pg.Pool({ connectionString: container.getConnectionUri() });
    try {
      const repo2 = createPgCartRepository(pool2);
      const lines = await repo2.list('c1');
      expect(lines).toEqual(await repo1.list('c1'));
      expect(lines).toHaveLength(2);
      expect(lines).toContainEqual({ menuItemId: 'm1', quantity: 2, unitPricePence: 500 });
    } finally {
      await pool2.end();
    }
  });

  it('adding the same item twice sums quantities; setQuantity and remove report presence', async () => {
    const repo = createPgCartRepository(pool);
    await repo.add('c3', 'm1', 1, 500);
    await repo.add('c3', 'm1', 2, 500);
    expect((await repo.list('c3'))[0].quantity).toBe(3);
    expect(await repo.setQuantity('c3', 'm1', 5)).toBe(true);
    expect(await repo.setQuantity('c3', 'zz', 5)).toBe(false);
    expect(await repo.remove('c3', 'm1')).toBe(true);
    expect(await repo.remove('c3', 'm1')).toBe(false);
  });

  it('migrate is re-runnable and the down migration drops the table', async () => {
    expect(await migrate(pool)).toEqual([]);
    const downs = (await readdir(migrationsDir)).filter((f) => f.endsWith('.down.sql')).sort().reverse();
    for (const f of downs) await pool.query(await readFile(path.join(migrationsDir, f), 'utf8'));
    const { rows } = await pool.query("select to_regclass('cart_items') as t");
    expect(rows[0].t).toBeNull();
  });
});
