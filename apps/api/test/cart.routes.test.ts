import { afterEach, describe, expect, it } from 'vitest';
import { auth, setup } from './helpers.js';

let app: ReturnType<typeof setup>['app'];
afterEach(() => app.close());

const add = (token = 'tok-a', payload: object = { menuItemId: 'm1' }) =>
  app.inject({ method: 'POST', url: '/cart/items', headers: auth(token), payload });
const get = (token = 'tok-a') => app.inject({ method: 'GET', url: '/cart', headers: auth(token) });

describe('cart routes', () => {
  it('AC1: adds an item to the cart', async () => {
    ({ app } = setup());
    const res = await add();
    expect(res.statusCode).toBe(201);
    expect(res.json().items).toEqual([expect.objectContaining({ menuItemId: 'm1', name: 'Soup', quantity: 1 })]);
    expect(res.json().totalPence).toBe(500);
  });

  it('AC1: rejects unknown and unavailable items', async () => {
    ({ app } = setup([{ id: 'm2', name: 'Pie', pricePence: 700, available: false }]));
    expect((await add('tok-a', { menuItemId: 'nope' })).statusCode).toBe(404);
    const res = await add('tok-a', { menuItemId: 'm2' });
    expect(res.statusCode).toBe(409);
    expect(res.json().error).toBe('menu_item_unavailable');
  });

  it('adding the same item twice sums quantities', async () => {
    ({ app } = setup());
    await add();
    await add('tok-a', { menuItemId: 'm1', quantity: 2 });
    expect((await get()).json().items[0].quantity).toBe(3);
  });

  it('AC2: changes the quantity, validates 1..99, 404 for absent line', async () => {
    ({ app } = setup());
    await add();
    const patch = (url: string, quantity: unknown) =>
      app.inject({ method: 'PATCH', url, headers: auth('tok-a'), payload: { quantity } });
    expect((await patch('/cart/items/m1', 3)).statusCode).toBe(200);
    expect((await get()).json().items[0].quantity).toBe(3);
    expect((await patch('/cart/items/m1', 0)).statusCode).toBe(400);
    expect((await patch('/cart/items/m1', 100)).statusCode).toBe(400);
    expect((await patch('/cart/items/m1', 1.5)).statusCode).toBe(400);
    expect((await patch('/cart/items/zzz', 2)).statusCode).toBe(404);
  });

  it('AC3: removes an item, idempotently', async () => {
    ({ app } = setup());
    await add();
    const del = () => app.inject({ method: 'DELETE', url: '/cart/items/m1', headers: auth('tok-a') });
    expect((await del()).statusCode).toBe(200);
    expect((await get()).json().items).toEqual([]);
    expect((await del()).statusCode).toBe(200);
  });

  it('AC5: two sessions of one account see the same cart; another customer does not', async () => {
    ({ app } = setup());
    await add('tok-a1', { menuItemId: 'm1', quantity: 2 });
    expect((await get('tok-a2')).json()).toEqual((await get('tok-a1')).json());
    expect((await get('tok-a2')).json().items[0].quantity).toBe(2);
    expect((await get('tok-b')).json().items).toEqual([]);
  });

  it('AC8: signed-out requests get 401', async () => {
    ({ app } = setup());
    const calls = [
      { method: 'POST', url: '/cart/items', payload: { menuItemId: 'm1' } },
      { method: 'PATCH', url: '/cart/items/m1', payload: { quantity: 2 } },
      { method: 'DELETE', url: '/cart/items/m1' },
      { method: 'GET', url: '/cart' },
    ] as const;
    for (const call of calls) {
      const res = await app.inject(call);
      expect(res.statusCode).toBe(401);
      expect(res.json()).toEqual({ error: 'unauthenticated' });
    }
    expect((await app.inject({ method: 'GET', url: '/cart', headers: auth('bogus') })).statusCode).toBe(401);
  });
});
