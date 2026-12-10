import { buildApp } from '../src/app.js';
import { createMemoryCartRepository } from '../src/cart/repository.js';
import type { MenuEntry } from '../src/menu/catalogue.js';

export const tokens: Record<string, string> = { 'tok-a': 'c1', 'tok-a1': 'c1', 'tok-a2': 'c1', 'tok-b': 'c2' };

export const auth = (token: string) => ({ authorization: `Bearer ${token}` });

export function setup(menu: MenuEntry[] = [{ id: 'm1', name: 'Soup', pricePence: 500, available: true }]) {
  const entries = new Map(menu.map((m) => [m.id, { ...m }]));
  const app = buildApp({
    cart: createMemoryCartRepository(),
    sessions: { customerIdFor: async (t) => (t ? (tokens[t] ?? null) : null) },
    catalogue: { getMany: async (ids) => ids.flatMap((id) => (entries.has(id) ? [{ ...entries.get(id)! }] : [])) },
  });
  return { app, entries };
}
