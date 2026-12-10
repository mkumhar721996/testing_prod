import { beforeEach, expect, it, vi } from "vitest";

const apiFetch = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`REDIRECT ${url}`);
  }),
);
vi.mock("@/lib/api", () => ({ apiFetch }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { addToCart, removeItem, setQuantity } from "@/app/cart/actions";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

beforeEach(() => {
  apiFetch.mockReset();
  redirect.mockClear();
});

it("AC8/AC9: a 401 on add redirects to sign-in with the menu item as returnTo", async () => {
  apiFetch.mockResolvedValue(new Response("{}", { status: 401 }));
  await expect(addToCart(form({ menuItemId: "m1", returnTo: "/menu/m1" }))).rejects.toThrow(
    "REDIRECT /sign-in?returnTo=%2Fmenu%2Fm1",
  );
});

it("AC9: an unsafe returnTo is replaced before redirecting", async () => {
  apiFetch.mockResolvedValue(new Response("{}", { status: 401 }));
  await expect(addToCart(form({ menuItemId: "m1", returnTo: "//evil.example" }))).rejects.toThrow(
    "REDIRECT /sign-in?returnTo=%2F",
  );
});

it("AC8: a 401 on change redirects to sign-in", async () => {
  apiFetch.mockResolvedValue(new Response("{}", { status: 401 }));
  await expect(setQuantity(form({ menuItemId: "m1", quantity: "2" }))).rejects.toThrow("REDIRECT /sign-in");
  await expect(removeItem(form({ menuItemId: "m1" }))).rejects.toThrow("REDIRECT /sign-in");
});

it("AC1: a successful add posts to the API and opens the cart", async () => {
  apiFetch.mockResolvedValue(new Response("{}", { status: 201 }));
  await expect(addToCart(form({ menuItemId: "m1", returnTo: "/menu/m1" }))).rejects.toThrow("REDIRECT /cart");
  expect(apiFetch).toHaveBeenCalledWith("/cart/items", { method: "POST", body: JSON.stringify({ menuItemId: "m1" }) });
});

it("AC2/AC3: change and remove call the API", async () => {
  apiFetch.mockResolvedValue(new Response("{}", { status: 200 }));
  await setQuantity(form({ menuItemId: "m1", quantity: "3" }));
  expect(apiFetch).toHaveBeenCalledWith("/cart/items/m1", { method: "PATCH", body: JSON.stringify({ quantity: 3 }) });
  await removeItem(form({ menuItemId: "m1" }));
  expect(apiFetch).toHaveBeenCalledWith("/cart/items/m1", { method: "DELETE" });
});
