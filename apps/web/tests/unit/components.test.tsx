import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { AddToCartForm } from "@/components/AddToCartForm";
import { CartTable } from "@/components/CartTable";
import { CheckoutIssues } from "@/components/CheckoutIssues";

const items = [{ menuItemId: "m1", name: "Soup", quantity: 3, unitPricePence: 500, lineTotalPence: 1500 }];

it("AC1: add-to-cart control", () => {
  const html = renderToString(<AddToCartForm menuItemId="m1" returnTo="/menu/m1" />);
  expect(html).toContain("Add to cart");
  expect(html).toContain('value="/menu/m1"');
  expect(html).toContain("#i-plus");
});

it("AC2/AC3: cart row shows quantity and a labelled remove button", () => {
  const html = renderToString(<CartTable items={items} />);
  expect(html).toContain('value="3"');
  expect(html).toContain("Update quantity");
  expect(html).toContain('aria-label="Remove Soup"');
  expect(html).toContain("#i-trash");
  expect(html).toContain("£15.00");
});

it("AC11: issues show status and new price", () => {
  const html = renderToString(
    <CheckoutIssues
      issues={[
        { menuItemId: "m1", name: "Soup", reason: "price_changed", previousPricePence: 500, newPricePence: 650 },
        { menuItemId: "m2", name: "Pie", reason: "unavailable" },
      ]}
    />,
  );
  expect(html).toContain("Price changed");
  expect(html).toContain("£6.50");
  expect(html).toContain("Unavailable");
});
