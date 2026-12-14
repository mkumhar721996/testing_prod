import { describe, expect, it } from 'vitest';
import { setup } from './helpers.js';

async function created() {
  const ctx = await setup();
  const res = await ctx.app.inject({ method: 'POST', url: '/employees', headers: ctx.hr, payload: ctx.validBody });
  return { ...ctx, id: res.json().id as string };
}

describe('PATCH /employees/:id (AC2)', () => {
  it('lets HR change job and personal details', async () => {
    const { app, hr, id } = await created();
    const res = await app.inject({
      method: 'PATCH',
      url: `/employees/${id}`,
      headers: hr,
      payload: { jobTitle: 'Senior support lead', workPhone: '+44 20 7946 0000' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().jobTitle).toBe('Senior support lead');
    const get = (await app.inject({ method: 'GET', url: `/employees/${id}`, headers: hr })).json();
    expect(get.workPhone).toBe('+44 20 7946 0000');
  });

  it('changes the department by name', async () => {
    const { app, hr, id } = await created();
    const res = await app.inject({ method: 'PATCH', url: `/employees/${id}`, headers: hr, payload: { department: 'Finance' } });
    expect(res.json().department).toBe('Finance');
  });

  it('refuses to empty a required field', async () => {
    const { app, hr, id } = await created();
    const res = await app.inject({ method: 'PATCH', url: `/employees/${id}`, headers: hr, payload: { jobTitle: '  ' } });
    expect(res.statusCode).toBe(422);
    expect(res.json().fields).toHaveProperty('jobTitle');
  });

  it('refuses a change that makes the person a duplicate', async () => {
    const { app, hr, id, root } = await created();
    const res = await app.inject({
      method: 'PATCH',
      url: `/employees/${id}`,
      headers: hr,
      payload: { workEmail: root.workEmail },
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().existing.id).toBe(root.id);
  });

  it('refuses to make an employee their own manager', async () => {
    const { app, hr, id } = await created();
    const res = await app.inject({ method: 'PATCH', url: `/employees/${id}`, headers: hr, payload: { managerId: id } });
    expect(res.statusCode).toBe(422);
    expect(res.json().fields).toHaveProperty('managerId');
  });

  it('refuses a manager change that creates a reporting cycle', async () => {
    const { app, hr, id, root } = await created();
    const res = await app.inject({ method: 'PATCH', url: `/employees/${root.id}`, headers: hr, payload: { managerId: id } });
    expect(res.statusCode).toBe(422);
    expect(res.json().fields).toHaveProperty('managerId');
  });

  it('answers 409 when the unique index catches a concurrent duplicate on update', async () => {
    const { app, repo, hr, id, root } = await created();
    const original = repo.findDuplicate.bind(repo);
    let calls = 0;
    repo.findDuplicate = async (c) => (++calls === 1 ? null : original(c));
    repo.update = async () => {
      throw Object.assign(new Error('unique'), { code: '23505' });
    };
    const res = await app.inject({ method: 'PATCH', url: `/employees/${id}`, headers: hr, payload: { workEmail: root.workEmail } });
    expect(res.statusCode).toBe(409);
    expect(res.json().existing.id).toBe(root.id);
  });

  it('returns 404 for an unknown record', async () => {
    const { app, hr } = await setup();
    const res = await app.inject({ method: 'PATCH', url: '/employees/nope', headers: hr, payload: { jobTitle: 'x' } });
    expect(res.statusCode).toBe(404);
  });
});
