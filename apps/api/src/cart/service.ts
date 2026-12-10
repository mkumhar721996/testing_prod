import type { MenuCatalogue } from '../menu/catalogue.js';
import type { CartRepository, CartView } from './types.js';

export async function cartView(repo: CartRepository, catalogue: MenuCatalogue, customerId: string): Promise<CartView> {
  const lines = await repo.list(customerId);
  const names = new Map((await catalogue.getMany(lines.map((l) => l.menuItemId))).map((m) => [m.id, m.name]));
  const items = lines.map((l) => ({
    menuItemId: l.menuItemId,
    name: names.get(l.menuItemId) ?? l.menuItemId,
    quantity: l.quantity,
    unitPricePence: l.unitPricePence,
    lineTotalPence: l.quantity * l.unitPricePence,
  }));
  return { items, totalPence: items.reduce((sum, i) => sum + i.lineTotalPence, 0) };
}
