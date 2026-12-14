import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';

const url = '/trips/lisbon-porto';

describe('GET /trips/:id', () => {
  it('returns the Lisbon and Porto trip', async () => {
    const app = buildApp();
    const res = await app.inject({ method: 'GET', url });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      name: 'Lisbon and Porto',
      dates: '12–16 May',
      travellers: ['Amara Okafor', 'Tomás Ribeiro'],
    });
    await app.close();
  });

  it('returns 404 for an unknown trip', async () => {
    const app = buildApp();
    const res = await app.inject({ method: 'GET', url: '/trips/nope' });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});

describe('POST /trips/:id/activities', () => {
  it('rejects a blank title and stores nothing', async () => {
    const app = buildApp();
    const res = await app.inject({
      method: 'POST',
      url: `${url}/activities`,
      payload: { title: '   ', dayIndex: 1, time: '10:00', kind: 'Sight' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toHaveProperty('message');
    const trip = (await app.inject({ method: 'GET', url })).json();
    expect(trip.days[1].activities).toHaveLength(2);
    await app.close();
  });

  it('adds a valid activity to Day 2', async () => {
    const app = buildApp();
    const res = await app.inject({
      method: 'POST',
      url: `${url}/activities`,
      payload: { title: 'Visit LX Factory', dayIndex: 1, time: '11:00', kind: 'Sight' },
    });
    expect(res.statusCode).toBe(201);
    const trip = (await app.inject({ method: 'GET', url })).json();
    expect(trip.days[1].activities.map((a: { title: string }) => a.title)).toContain('Visit LX Factory');
    await app.close();
  });

  it('returns 404 for an unknown day or trip', async () => {
    const app = buildApp();
    const body = { title: 'X', time: '10:00', kind: 'Food' };
    const day = await app.inject({ method: 'POST', url: `${url}/activities`, payload: { ...body, dayIndex: 9 } });
    expect(day.statusCode).toBe(404);
    const trip = await app.inject({ method: 'POST', url: '/trips/nope/activities', payload: { ...body, dayIndex: 0 } });
    expect(trip.statusCode).toBe(404);
    await app.close();
  });
});
