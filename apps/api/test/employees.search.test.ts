import { expect, it } from 'vitest';
import { setup } from './helpers.js';

it('searches by name, email or employee number', async () => {
  const { app, hr, validBody } = await setup();
  const made = (await app.inject({ method: 'POST', url: '/employees', headers: hr, payload: validBody })).json();
  const find = async (q: string) =>
    (await app.inject({ method: 'GET', url: `/employees?q=${encodeURIComponent(q)}`, headers: hr })).json();
  expect(await find('amara')).toHaveLength(1);
  expect(await find('OKAFOR@example')).toHaveLength(1);
  expect(await find(made.employeeNumber)).toHaveLength(1);
  expect(await find('zzz')).toHaveLength(0);
  expect(await find('')).toHaveLength(2);
});
