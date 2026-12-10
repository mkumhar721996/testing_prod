import { CheckoutIssues } from "@/components/CheckoutIssues";
import { isPaymentOutcome, PaymentError } from "@/components/PaymentError";
import { apiFetch, type Cart, type CheckoutIssue } from "@/lib/api";
import { formatPence } from "@/lib/money";

async function load(): Promise<{ cart: Cart | null; issues: CheckoutIssue[] }> {
  try {
    const cartRes = await apiFetch("/cart");
    const cart = cartRes.ok ? ((await cartRes.json()) as Cart) : null;
    const check = await apiFetch("/checkout/check", { method: "POST" });
    const body = check.status === 409 ? ((await check.json()) as { issues?: CheckoutIssue[] }) : {};
    return { cart, issues: body.issues ?? [] };
  } catch {
    return { cart: null, issues: [] };
  }
}

/** Stripe session creation and the `?payment=` redirect belong to the payment story; this only displays the outcome. */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const { payment } = await searchParams;
  const { cart, issues } = await load();
  return (
    <div className="page">
      <div className="page-header">
        <h1 style={{ fontSize: "var(--font-size-3xl)" }}>Check your order</h1>
      </div>
      <div className="page-body">
        {isPaymentOutcome(payment) && <PaymentError />}
        {issues.length > 0 && <CheckoutIssues issues={issues} />}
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
            <div className="card">
              <ul className="stack stack-sm">
                {cart.items.map((item) => (
                  <li key={item.menuItemId} className="cluster cluster-between">
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span>{formatPence(item.lineTotalPence)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="card cluster cluster-between">
              <strong>Total {formatPence(cart.totalPence)}</strong>
              <button type="button" className="btn btn-primary" disabled={issues.length > 0}>
                Continue to payment
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
