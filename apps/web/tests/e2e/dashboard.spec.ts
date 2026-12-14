import { expect, test, type Page } from "@playwright/test";

const stock = (symbol: string, name: string, price: number, change: number) => ({
  symbol,
  name,
  price,
  change,
  volume: 10_000_000,
});

async function stubApi(page: Page) {
  let sip = {
    status: "Active",
    monthlyAmount: 500,
    nextDebit: "Jan 5",
    totalInvested: 6250,
    currentValue: 6842,
    invested: [500, 1000, 6250],
    value: [498, 1010, 6842],
    instalments: [{ date: "Dec 5", amount: 500, units: 3.12, status: "Paid" }],
  };

  await page.route("**/api/market/overview", (route) =>
    route.fulfill({
      json: {
        indices: [{ name: "S&P 500", value: 5482.1, change: 0.82 }],
        gainers: [],
        losers: [],
        news: [{ title: "Stubbed headline" }],
        ipos: [],
        asOf: "2026-01-02T21:00:00.000Z",
      },
    }),
  );
  await page.route("**/api/watchlist", (route) =>
    route.fulfill({ json: [stock("AAPL", "Apple Inc.", 212.45, 1.2), stock("TSLA", "Tesla Inc.", 247.31, -2.1)] }),
  );
  await page.route("**/api/stocks/**", (route) => route.fulfill({ json: { points: [1, 3, 2, 4] } }));
  await page.route("**/api/sip/pause", (route) => route.fulfill({ json: (sip = { ...sip, status: "Paused" }) }));
  await page.route("**/api/sip", async (route) => {
    if (route.request().method() === "PATCH") {
      sip = { ...sip, monthlyAmount: route.request().postDataJSON().monthlyAmount };
    }
    await route.fulfill({ json: sip });
  });
}

test("dashboard to SIP detail: pause, edit amount, back to Overview", async ({ page }) => {
  await stubApi(page);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "AAPL · Apple Inc." })).toBeVisible();

  await page.getByRole("link", { name: "View SIP detail" }).click();
  await expect(page).toHaveURL(/\/sip$/);

  await page.getByRole("button", { name: "Pause SIP" }).click();
  await expect(page.getByRole("button", { name: "Resume SIP" })).toBeVisible();
  await expect(page.getByText("SIP paused. No debit on Jan 5")).toBeVisible();

  await page.getByRole("button", { name: "Edit amount" }).click();
  await page.getByLabel("Monthly amount (USD)").fill("750");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator(".stat-value", { hasText: "$750" })).toBeVisible();

  await page.getByRole("link", { name: "Overview", exact: true }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "AAPL · Apple Inc." })).toBeVisible();
});
