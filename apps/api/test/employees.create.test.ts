import { describe, expect, it } from 'vitest';
import { setup } from './helpers.js';

describe('POST /employees (AC1, AC4, AC5, AC6)', () => {
  it('creates a record HR can read back', async () => {
    const { app, hr, validBody } = await setup();
    const res = await app.inject({ method: 'POST', url: '/employees', headers: hr, payload: validBody });
    expect(res.statusCode).toBe(201);
    const get = await app.inject({ method: 'GET', url: `/employees/${res.json().id}`, headers: hr });
    expect(get.json().name).toBe(validBody.name);
    expect(get.json().department).toBe('Customer support');
  });

  it('has no bulk import route', async () => {
    const { app, hr } = await setup();
    const res = await app.inject({ method: 'POST', url: '/employees/import', headers: hr });
    expect(res.statusCode).toBe(404);
  });

  it('refuses a duplicate work email in a different case, naming the existing record', async () => {
    const { app, repo, hr, validBody } = await setup();
    const first = (await app.inject({ method: 'POST', url: '/employees', headers: hr, payload: validBody })).json();
    const before = (await repo.list()).length;
    const res = await app.inject({
      method: 'POST',
      url: '/employees',
      headers: hr,
      payload: { ...validBody, name: 'Someone Else', workEmail: validBody.workEmail.toUpperCase() },
    });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({
      code: 'duplicate_employee',
      existing: { id: first.id, employeeNumber: first.employeeNumber, name: first.name },
    });
    expect(await repo.list()).toHaveLength(before);
  });

  it('refuses the same name and start date', async () => {
    const { app, repo, hr, validBody } = await setup();
    const first = (await app.inject({ method: 'POST', url: '/employees', headers: hr, payload: validBody })).json();
    const before = (await repo.list()).length;
    const res = await app.inject({
      method: 'POST',
      url: '/employees',
      headers: hr,
      payload: { ...validBody, workEmail: 'other@example.com' },
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().existing.id).toBe(first.id);
    expect(await repo.list()).toHaveLength(before);
  });

  describe.each(['name', 'workEmail', 'jobTitle', 'department', 'managerId', 'startDate'])('empty %s', (field) => {
    it.each(['', '   '])('is refused for %j', async (blank) => {
      const { app, repo, hr, validBody } = await setup();
      const before = (await repo.list()).length;
      const res = await app.inject({
        method: 'POST',
        url: '/employees',
        headers: hr,
        payload: { ...validBody, [field]: blank },
      });
      expect(res.statusCode).toBe(422);
      expect(res.json().code).toBe('validation_failed');
      expect(res.json().fields).toHaveProperty(field);
      expect(await repo.list()).toHaveLength(before);
    });
  });
});
