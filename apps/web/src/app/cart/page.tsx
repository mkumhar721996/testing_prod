import { continueToPayment } from "./actions";
import { CartTable } from "@/components/CartTable";
import { apiFetch, type Cart } from "@/lib/api";
import { formatPence } from "@/lib/money";

async function loadCart(): Promise<Cart | null> {
  try {
    const res = await apiFetch("/cart");
    return res.ok ? ((await res.json()) as Cart) : null;
  } catch {
    return null;
  }
}

export default async function CartPage() {
  const cart = await loadCart();
  return (
    <div className="page">
      <div className="page-header">
        <h1 style={{ fontSize: "var(--font-size-3xl)" }}>Your cart</h1>
      </div>
      <div className="page-body">
        {cart === null ? (
          <div className="alert alert-danger" role="alert">
            <span>We could not load your cart. Try again.</span>
          </div>
        ) : cart.items.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <h3>Your cart is empty</h3>
              <p>
                <a href="/menu">Browse the menu</a> to add something.
              </p>
            </div>
          </div>
        ) : (
          <>
            <CartTable items={cart.items} />
            <div className="card cluster cluster-between">
              <strong>Total {formatPence(cart.totalPence)}</strong>
              <form action={continueToPayment}>
                <button type="submit" className="btn btn-primary">
                  Continue to payment
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
