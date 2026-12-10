import { cookies } from "next/headers";

export interface CartItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPricePence: number;
  lineTotalPence: number;
}

export interface Cart {
  items: CartItem[];
  totalPence: number;
}

export interface CheckoutIssue {
  menuItemId: string;
  name: string;
  reason: "unavailable" | "price_changed";
  newPricePence?: number;
  previousPricePence?: number;
}

export const SESSION_COOKIE = "session";

/** Calls the Web API, forwarding the session cookie as a Bearer token. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const base = process.env.API_BASE_URL ?? "http://localhost:8081";
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const headers = new Headers(init.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (init.body) headers.set("content-type", "application/json");
  return fetch(`${base}${path}`, { ...init, headers, cache: "no-store" });
}
