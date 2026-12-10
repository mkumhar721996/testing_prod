import { removeItem, setQuantity } from "@/app/cart/actions";
import type { CartItem } from "@/lib/api";
import { formatPence } from "@/lib/money";
import { Icon } from "./Icon";

export function CartTable({ items }: { items: CartItem[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Item</th>
            <th className="num">Price</th>
            <th>Quantity</th>
            <th className="num">Total</th>
            <th>Remove</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.menuItemId}>
              <td>{item.name}</td>
              <td className="num">{formatPence(item.unitPricePence)}</td>
              <td>
                <form action={setQuantity} className="cluster">
                  <input type="hidden" name="menuItemId" value={item.menuItemId} />
                  <input
                    className="input"
                    type="number"
                    name="quantity"
                    min={1}
                    max={99}
                    defaultValue={item.quantity}
                    aria-label={`Quantity of ${item.name}`}
                  />
                  <button type="submit" className="btn btn-secondary">
                    Update quantity
                  </button>
                </form>
              </td>
              <td className="num">{formatPence(item.lineTotalPence)}</td>
              <td>
                <form action={removeItem}>
                  <input type="hidden" name="menuItemId" value={item.menuItemId} />
                  <button type="submit" className="btn btn-ghost btn-icon" aria-label={`Remove ${item.name}`}>
                    <Icon name="trash" />
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
