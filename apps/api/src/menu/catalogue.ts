import type { Pool } from 'pg';

export interface MenuEntry {
  id: string;
  name: string;
  pricePence: number;
  available: boolean;
}

/** Port to the Menu Browsing story's `menu_items` table. */
export interface MenuCatalogue {
  getMany(ids: string[]): Promise<MenuEntry[]>;
}

export function createPgMenuCatalogue(pool: Pool): MenuCatalogue {
  return {
    async getMany(ids) {
      if (ids.length === 0) return [];
      const { rows } = await pool.query<{ id: string; name: string; price_pence: number; available: boolean }>(
        'select id::text as id, name, price_pence, available from menu_items where id::text = any($1::text[])',
        [ids],
      );
      return rows.map((r) => ({ id: r.id, name: r.name, pricePence: r.price_pence, available: r.available }));
    },
  };
}
