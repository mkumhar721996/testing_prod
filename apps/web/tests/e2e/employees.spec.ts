import { expect, test } from "@playwright/test";

test("employee records offer Add employee and no import option (AC4)", async ({ page }) => {
  await page.goto("/settings/employees");
  await expect(page.getByRole("heading", { level: 1, name: "Employee records" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add employee" })).toBeVisible();
  await expect(page.getByText("Priya Raman")).toBeVisible();
  await expect(page.getByText(/import/i)).toHaveCount(0);
});
