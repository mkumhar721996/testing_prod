import { describe, expect, it } from 'vitest';
import { headersFor, setup } from './helpers.js';

describe('permissions (AC3)', () => {
  describe.each(['manager', 'employee'] as const)('as %s', (role) => {
    it.each([
      ['jobTitle', 'Director'],
      ['departmentId', 3],
      ['managerId', 'someone'],
    ])('cannot change %s', async (field, value) => {
      const { app, hr, validBody } = await setup();
      const id = (await app.inject({ method: 'POST', url: '/employees', headers: hr, payload: validBody })).json().id;
      const original = (await app.inject({ method: 'GET', url: `/employees/${id}`, headers: hr })).json();
      const res = await app.inject({
        method: 'PATCH',
        url: `/employees/${id}`,
        headers: await headersFor(role),
        payload: { [field]: value },
      });
      expect(res.statusCode).toBe(403);
      const after = (await app.inject({ method: 'GET', url: `/employees/${id}`, headers: hr })).json();
      expect(after[field]).toBe(original[field]);
    });

    it('cannot create a record but can read', async () => {
      const { app, validBody } = await setup();
      const headers = await headersFor(role);
      expect((await app.inject({ method: 'POST', url: '/employees', headers, payload: validBody })).statusCode).toBe(403);
      expect((await app.inject({ method: 'GET', url: '/employees', headers })).statusCode).toBe(200);
      expect((await app.inject({ method: 'GET', url: '/departments', headers })).statusCode).toBe(200);
    });
  });

  it('returns 401 without a token or with a bad one', async () => {
    const { app } = await setup();
    expect((await app.inject({ method: 'GET', url: '/employees' })).statusCode).toBe(401);
    const bad = { authorization: 'Bearer not-a-token' };
    expect((await app.inject({ method: 'GET', url: '/employees', headers: bad })).statusCode).toBe(401);
  });

  it('keeps /health unauthenticated', async () => {
    const { app } = await setup();
    expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200);
  });
});
