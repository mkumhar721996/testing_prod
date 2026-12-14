import type { WatchRow } from "./watchlist";

export type Range = "1D" | "1W" | "1M" | "1Y";

export interface IndexQuote {
  name: string;
  value: number;
  change: number;
}

export interface Mover {
  symbol: string;
  name: string;
  price: number;
  change: number;
}

export interface Overview {
  indices: IndexQuote[];
  gainers: Mover[];
  losers: Mover[];
  news: { title: string }[];
  ipos: { symbol: string; name: string; date: string; priceRange: string }[];
  asOf: string;
}

export interface SymbolMatch {
  symbol: string;
  name: string;
}

export interface Instalment {
  date: string;
  amount: number;
  units: number;
  status: string;
}

export interface SipPlan {
  status: "Active" | "Paused";
  monthlyAmount: number;
  nextDebit: string;
  totalInvested: number;
  currentValue: number;
  invested: number[];
  value: number[];
  instalments: Instalment[];
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: { error?: string; message?: string } | null,
  ) {
    super(body?.message ?? body?.error ?? `Request failed with ${status}`);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: init?.body ? { "content-type": "application/json" } : undefined,
  });
  if (!res.ok) {
    throw new ApiError(res.status, await res.json().catch(() => null));
  }
  return (await res.json()) as T;
}

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const getOverview = () => request<Overview>("/api/market/overview");
export const getWatchlist = () => request<WatchRow[]>("/api/watchlist");
export const searchSymbols = (q: string) => request<SymbolMatch[]>(`/api/symbols?q=${encodeURIComponent(q)}`);
export const addToWatchlist = (symbol: string) => request<WatchRow>("/api/watchlist", send("POST", { symbol }));
export const getHistory = (symbol: string, range: Range) =>
  request<{ symbol: string; range: Range; points: number[] }>(
    `/api/stocks/${encodeURIComponent(symbol)}/history?range=${range}`,
  );
export const getSip = () => request<SipPlan>("/api/sip");
export const pauseSip = () => request<SipPlan>("/api/sip/pause", send("POST"));
export const resumeSip = () => request<SipPlan>("/api/sip/resume", send("POST"));
export const updateSipAmount = (monthlyAmount: number) => request<SipPlan>("/api/sip", send("PATCH", { monthlyAmount }));
