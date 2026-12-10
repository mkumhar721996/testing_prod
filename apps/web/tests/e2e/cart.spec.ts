import { expect, test } from "@playwright/test";

test("signed-out visit to the cart goes to sign-in and remembers where to return", async ({ page }) => {
  await page.goto("/cart");
  await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Fcart$/);
});

test("signed-out visit to checkout goes to sign-in", async ({ page }) => {
  await page.goto("/checkout?payment=failed");
  await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Fcheckout%3Fpayment%3Dfailed$/);
});
