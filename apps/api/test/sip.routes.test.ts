import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';

describe('SIP routes', () => {
  it('starts Active at $500 with the design totals', async () => {
    const app = buildApp();
    const res = await app.inject({ method: 'GET', url: '/api/sip' });
    expect(res.statusCode).toBe(200);
    const sip = res.json();
    expect(sip).toMatchObject({
      status: 'Active',
      monthlyAmount: 500,
      nextDebit: 'Jan 5',
      totalInvested: 6250,
      currentValue: 6842,
    });
    expect(sip.invested).toHaveLength(13);
    expect(sip.value).toHaveLength(13);
    expect(sip.instalments).toHaveLength(3);
    await app.close();
  });

  it('pauses and resumes (AC 13, 16)', async () => {
    const app = buildApp();
    const paused = await app.inject({ method: 'POST', url: '/api/sip/pause' });
    expect(paused.json().status).toBe('Paused');
    expect((await app.inject({ method: 'GET', url: '/api/sip' })).json().status).toBe('Paused');
    const resumed = await app.inject({ method: 'POST', url: '/api/sip/resume' });
    expect(resumed.json().status).toBe('Active');
    await app.close();
  });

  it.each([25, 30, 750])('saves a monthly amount of %i (AC 20, 22, 28)', async (monthlyAmount) => {
    const app = buildApp();
    const res = await app.inject({ method: 'PATCH', url: '/api/sip', payload: { monthlyAmount } });
    expect(res.statusCode).toBe(200);
    expect(res.json().monthlyAmount).toBe(monthlyAmount);
    expect((await app.inject({ method: 'GET', url: '/api/sip' })).json().monthlyAmount).toBe(monthlyAmount);
    await app.close();
  });

  it.each([24, 0, -5, 'abc', null])('rejects %j and keeps the amount (AC 23, 25)', async (monthlyAmount) => {
    const app = buildApp();
    const res = await app.inject({ method: 'PATCH', url: '/api/sip', payload: { monthlyAmount } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'amount_too_small', message: 'Enter an amount of at least $25.' });
    expect((await app.inject({ method: 'GET', url: '/api/sip' })).json().monthlyAmount).toBe(500);
    await app.close();
  });
});
