import { expect, test } from "@playwright/test";

test("plan a trip day by day", async ({ page }) => {
  await page.goto("/trips/lisbon-porto");
  await expect(page.getByRole("heading", { level: 1, name: "Lisbon and Porto" })).toBeVisible();

  await page.getByRole("button", { name: "Sights" }).click();
  await expect(page.getByText("Dinner at Time Out Market")).toHaveCount(0);

  await page.getByRole("button", { name: "Share trip" }).click();
  await expect(page.getByText("Link to Lisbon and Porto copied")).toBeVisible();

  await page.getByRole("button", { name: "Add activity" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Activity").fill("Visit LX Factory");
  await dialog.getByLabel("Day").selectOption({ label: "Day 2" });
  await dialog.getByRole("button", { name: "Add activity" }).click();

  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Day 2" }).getByText("Visit LX Factory")).toBeVisible();
});
