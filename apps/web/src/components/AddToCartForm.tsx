import { addToCart } from "@/app/cart/actions";
import { Icon } from "./Icon";

/** Mounted on the menu item page by Menu Browsing; `returnTo` is where sign-in brings the visitor back. */
export function AddToCartForm({ menuItemId, returnTo }: { menuItemId: string; returnTo: string }) {
  return (
    <form action={addToCart}>
      <input type="hidden" name="menuItemId" value={menuItemId} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <button type="submit" className="btn btn-primary">
        <Icon name="plus" />
        Add to cart
      </button>
    </form>
  );
}
