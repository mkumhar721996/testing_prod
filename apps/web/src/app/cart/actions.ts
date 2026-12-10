"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { safeReturnTo, signInRedirect } from "@/lib/return-to";

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

/** Signed-out (401) visitors go to sign-in and come back to `returnTo`. */
async function call(path: string, init: RequestInit, returnTo: string): Promise<Response> {
  const res = await apiFetch(path, init);
  if (res.status === 401) redirect(signInRedirect(safeReturnTo(returnTo)));
  return res;
}

export async function addToCart(form: FormData): Promise<void> {
  const returnTo = text(form, "returnTo");
  const res = await call(
    "/cart/items",
    { method: "POST", body: JSON.stringify({ menuItemId: text(form, "menuItemId") }) },
    returnTo,
  );
  if (!res.ok) redirect(`${safeReturnTo(returnTo)}`);
  redirect("/cart");
}

export async function setQuantity(form: FormData): Promise<void> {
  const id = encodeURIComponent(text(form, "menuItemId"));
  await call(
    `/cart/items/${id}`,
    { method: "PATCH", body: JSON.stringify({ quantity: Number(text(form, "quantity")) }) },
    "/cart",
  );
  revalidatePath("/cart");
}

export async function removeItem(form: FormData): Promise<void> {
  await call(`/cart/items/${encodeURIComponent(text(form, "menuItemId"))}`, { method: "DELETE" }, "/cart");
  revalidatePath("/cart");
}

/** Read-only check; the checkout page shows any issues it finds. */
export async function continueToPayment(): Promise<void> {
  await call("/checkout/check", { method: "POST" }, "/cart");
  redirect("/checkout");
}
