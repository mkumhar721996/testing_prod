import { vi } from "vitest";
import type { Overview, SipPlan } from "@/lib/api";
import type { WatchRow } from "@/lib/watchlist";

export const stockRow = (symbol: string, name: string, price: number, change: number): WatchRow => ({
  symbol,
  name,
  price,
  change,
  volume: 10_000_000,
});
const row = stockRow;

export const stocks: WatchRow[] = [
  row("AAPL", "Apple Inc.", 212.45, 1.2),
  row("MSFT", "Microsoft Corp.", 431.07, 0.6),
  row("NVDA", "NVIDIA Corp.", 118.9, -0.4),
  row("TSLA", "Tesla Inc.", 247.31, -2.1),
  row("AMZN", "Amazon.com Inc.", 198.62, 0.9),
  row("GOOGL", "Alphabet Inc.", 176.34, 0.3),
  row("META", "Meta Platforms Inc.", 582.9, 1.6),
  row("JPM", "JPMorgan Chase & Co.", 241.05, -0.7),
  row("V", "Visa Inc.", 312.48, 0.2),
  row("NFLX", "Netflix Inc.", 934.15, -1.3),
];

export const overview: Overview = {
  indices: [
    { name: "S&P 500", value: 5482.1, change: 0.82 },
    { name: "NASDAQ Composite", value: 17905.37, change: 1.14 },
    { name: "Dow Jones", value: 38912.44, change: -0.21 },
  ],
  gainers: [{ symbol: "GNR", name: "Feed Gainer Co", price: 10, change: 5 }],
  losers: [{ symbol: "LSR", name: "Feed Loser Co", price: 10, change: -5 }],
  news: [{ title: "Feed headline one" }],
  ipos: [{ symbol: "ZZZ", name: "Zeta Zone", date: "Feb 2", priceRange: "$10–$12" }],
  asOf: "2026-01-02T21:00:00.000Z",
};

export const seedSip = (): SipPlan => ({
  status: "Active",
  monthlyAmount: 500,
  nextDebit: "Jan 5",
  totalInvested: 6250,
  currentValue: 6842,
  invested: [500, 1000, 6250],
  value: [498, 1010, 6842],
  instalments: [{ date: "Dec 5", amount: 500, units: 3.12, status: "Paid" }],
});

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export interface StubOptions {
  watchlist?: WatchRow[];
  sip?: SipPlan;
  /** Return a Response to take over a request, or undefined to use the default. */
  handler?: (url: string, init: RequestInit) => Response | Promise<Response> | undefined;
}

export interface Call {
  url: string;
  method: string;
  body: unknown;
}

/** Stubs global fetch with an in-memory copy of the Web API. */
export function stubApi(options: StubOptions = {}) {
  const watchlist = [...(options.watchlist ?? stocks)];
  let sip = options.sip ?? seedSip();
  const calls: Call[] = [];

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const method = init.method ?? "GET";
    const body = typeof init.body === "string" ? JSON.parse(init.body) : undefined;
    calls.push({ url, method, body });

    const custom = options.handler?.(url, init);
    if (custom) return custom;

    if (url === "/api/market/overview") return json(overview);
    if (url === "/api/watchlist" && method === "GET") return json(watchlist);
    if (url === "/api/watchlist" && method === "POST") {
      const added = row(body.symbol, "Salesforce Inc.", 300.5, 0.4);
      watchlist.push(added);
      return json(added, 201);
    }
    if (url.startsWith("/api/symbols")) return json([{ symbol: "CRM", name: "Salesforce Inc." }]);
    if (url.startsWith("/api/stocks/")) return json({ points: [1, 3, 2, 4] });
    if (url === "/api/sip" && method === "GET") return json(sip);
    if (url === "/api/sip/pause") return json((sip = { ...sip, status: "Paused" }));
    if (url === "/api/sip/resume") return json((sip = { ...sip, status: "Active" }));
    if (url === "/api/sip" && method === "PATCH") {
      if (body.monthlyAmount < 25) {
        return json({ error: "amount_too_small", message: "Enter an amount of at least $25." }, 400);
      }
      return json((sip = { ...sip, monthlyAmount: body.monthlyAmount }));
    }
    return json({ error: "not_found" }, 404);
  });

  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock };
}
