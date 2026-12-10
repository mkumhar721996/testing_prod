import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiFetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ apiFetch }));

import CheckoutPage from "@/app/checkout/page";

const cart = { items: [{ menuItemId: "m1", name: "Soup", quantity: 2, unitPricePence: 500, lineTotalPence: 1000 }], totalPence: 1000 };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const render = async (payment?: string) =>
  renderToString(await CheckoutPage({ searchParams: Promise.resolve(payment ? { payment } : {}) }));

beforeEach(() => {
  apiFetch.mockReset();
  apiFetch.mockImplementation(async (path: string) => (path === "/cart" ? json(cart) : json({ ok: true })));
});

describe("checkout page", () => {
  it.each(["failed", "declined", "abandoned"])("AC6/AC7: %s payment shows the error and the same cart", async (payment) => {
    const html = await render(payment);
    expect(html).toContain("Your payment did not go through");
    expect(html).toContain("alert-danger");
    expect(html).toContain("Soup");
    expect(html.replaceAll("<!-- -->", "")).toContain("Soup × 2");
  });

  it("AC7: no error without a payment outcome", async () => {
    expect(await render()).not.toContain("Your payment did not go through");
    expect(await render("bogus")).not.toContain("Your payment did not go through");
  });

  it("AC10/AC11: blocked checkout lists the issues and disables pay", async () => {
    apiFetch.mockImplementation(async (path: string) =>
      path === "/cart"
        ? json(cart)
        : json(
            {
              error: "cart_not_payable",
              issues: [{ menuItemId: "m1", name: "Soup", reason: "price_changed", previousPricePence: 500, newPricePence: 650 }],
            },
            409,
          ),
    );
    const html = await render();
    expect(html).toContain("Price changed");
    expect(html).toContain("£6.50");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Continue to payment/);
  });

  it("pay is enabled when nothing is wrong", async () => {
    expect(await render()).not.toMatch(/<button[^>]*disabled/);
  });
});
