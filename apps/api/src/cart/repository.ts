import type { Pool } from 'pg';
import { MAX_QUANTITY, type CartLine, type CartRepository } from './types.js';

export function createPgCartRepository(pool: Pool): CartRepository {
  return {
    async list(customerId) {
      const { rows } = await pool.query<{ menu_item_id: string; quantity: number; unit_price_pence: number }>(
        'select menu_item_id, quantity, unit_price_pence from cart_items where customer_id = $1 order by created_at, menu_item_id',
        [customerId],
      );
      return rows.map((r) => ({ menuItemId: r.menu_item_id, quantity: r.quantity, unitPricePence: r.unit_price_pence }));
    },
    async add(customerId, menuItemId, quantity, unitPricePence) {
      await pool.query(
        `insert into cart_items (customer_id, menu_item_id, quantity, unit_price_pence)
         values ($1, $2, least($3, ${MAX_QUANTITY}), $4)
         on conflict (customer_id, menu_item_id)
         do update set quantity = least(cart_items.quantity + $3, ${MAX_QUANTITY}), updated_at = now()`,
        [customerId, menuItemId, quantity, unitPricePence],
      );
    },
    async setQuantity(customerId, menuItemId, quantity) {
      const res = await pool.query(
        'update cart_items set quantity = $3, updated_at = now() where customer_id = $1 and menu_item_id = $2',
        [customerId, menuItemId, quantity],
      );
      return (res.rowCount ?? 0) > 0;
    },
    async remove(customerId, menuItemId) {
      const res = await pool.query('delete from cart_items where customer_id = $1 and menu_item_id = $2', [customerId, menuItemId]);
      return (res.rowCount ?? 0) > 0;
    },
  };
}

export function createMemoryCartRepository(): CartRepository {
  const carts = new Map<string, Map<string, CartLine>>();
  const cartOf = (customerId: string) => {
    let cart = carts.get(customerId);
    if (!cart) carts.set(customerId, (cart = new Map()));
    return cart;
  };
  return {
    async list(customerId) {
      return [...cartOf(customerId).values()].map((l) => ({ ...l }));
    },
    async add(customerId, menuItemId, quantity, unitPricePence) {
      const cart = cartOf(customerId);
      const existing = cart.get(menuItemId);
      cart.set(menuItemId, {
        menuItemId,
        quantity: Math.min((existing?.quantity ?? 0) + quantity, MAX_QUANTITY),
        unitPricePence: existing?.unitPricePence ?? unitPricePence,
      });
    },
    async setQuantity(customerId, menuItemId, quantity) {
      const line = cartOf(customerId).get(menuItemId);
      if (!line) return false;
      line.quantity = quantity;
      return true;
    },
    async remove(customerId, menuItemId) {
      return cartOf(customerId).delete(menuItemId);
    },
  };
}
