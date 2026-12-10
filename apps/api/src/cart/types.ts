export interface CartLine {
  menuItemId: string;
  quantity: number;
  unitPricePence: number;
}

export interface CartItemView {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPricePence: number;
  lineTotalPence: number;
}

export interface CartView {
  items: CartItemView[];
  totalPence: number;
}

export interface CartRepository {
  list(customerId: string): Promise<CartLine[]>;
  /** Upsert: adding an item already in the cart adds to its quantity. */
  add(customerId: string, menuItemId: string, quantity: number, unitPricePence: number): Promise<void>;
  /** Resolves false when the customer has no such line. */
  setQuantity(customerId: string, menuItemId: string, quantity: number): Promise<boolean>;
  remove(customerId: string, menuItemId: string): Promise<boolean>;
}

export const MAX_QUANTITY = 99;
