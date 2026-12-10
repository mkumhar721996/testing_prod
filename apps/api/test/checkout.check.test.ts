import { afterEach, describe, expect, it } from 'vitest';
import { auth, setup } from './helpers.js';

let ctx: ReturnType<typeof setup>;
afterEach(() => ctx.app.close());

const addM1 = () =>
  ctx.app.inject({ method: 'POST', url: '/cart/items', headers: auth('tok-a'), payload: { menuItemId: 'm1', quantity: 2 } });
const check = () => ctx.app.inject({ method: 'POST', url: '/checkout/check', headers: auth('tok-a') });
const cart = async () => (await ctx.app.inject({ method: 'GET', url: '/cart', headers: auth('tok-a') })).json();

describe('POST /checkout/check', () => {
  it('passes an unchanged cart', async () => {
    ctx = setup();
    await addM1();
    const res = await check();
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
  });

  it('AC10/AC11: blocks an unavailable item and names it', async () => {
    ctx = setup();
    await addM1();
    ctx.entries.get('m1')!.available = false;
    const res = await check();
    expect(res.statusCode).toBe(409);
    expect(res.json().error).toBe('cart_not_payable');
    expect(res.json().issues).toEqual([{ menuItemId: 'm1', name: 'Soup', reason: 'unavailable' }]);
  });

  it('AC10/AC11: blocks a changed price and shows both prices', async () => {
    ctx = setup();
    await addM1();
    ctx.entries.get('m1')!.pricePence = 650;
    const res = await check();
    expect(res.statusCode).toBe(409);
    expect(res.json().issues).toEqual([
      { menuItemId: 'm1', name: 'Soup', reason: 'price_changed', previousPricePence: 500, newPricePence: 650 },
    ]);
  });

  it('empty cart is cart_empty', async () => {
    ctx = setup();
    const res = await check();
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({ error: 'cart_empty' });
  });

  it('requires sign-in', async () => {
    ctx = setup();
    expect((await ctx.app.inject({ method: 'POST', url: '/checkout/check' })).statusCode).toBe(401);
  });

  it('AC6: never changes the cart, on the 200 and the 409 path', async () => {
    ctx = setup();
    await addM1();
    const before = await cart();
    await check();
    ctx.entries.get('m1')!.pricePence = 650;
    await check();
    ctx.entries.get('m1')!.available = false;
    await check();
    expect(await cart()).toEqual(before);
  });
});
