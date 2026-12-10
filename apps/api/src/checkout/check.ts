import type { MenuCatalogue } from '../menu/catalogue.js';
import type { CartLine } from '../cart/types.js';

export interface CheckoutIssue {
  menuItemId: string;
  name: string;
  reason: 'unavailable' | 'price_changed';
  newPricePence?: number;
  previousPricePence?: number;
}

/** Read-only: compares each cart line with the current menu entry. */
export async function findIssues(lines: CartLine[], catalogue: MenuCatalogue): Promise<CheckoutIssue[]> {
  const current = new Map((await catalogue.getMany(lines.map((l) => l.menuItemId))).map((m) => [m.id, m]));
  const issues: CheckoutIssue[] = [];
  for (const line of lines) {
    const entry = current.get(line.menuItemId);
    if (!entry || !entry.available) {
      issues.push({ menuItemId: line.menuItemId, name: entry?.name ?? line.menuItemId, reason: 'unavailable' });
    } else if (entry.pricePence !== line.unitPricePence) {
      issues.push({
        menuItemId: line.menuItemId,
        name: entry.name,
        reason: 'price_changed',
        previousPricePence: line.unitPricePence,
        newPricePence: entry.pricePence,
      });
    }
  }
  return issues;
}
