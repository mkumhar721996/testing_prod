// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "@/components/Dashboard";
import { json, stockRow, stocks, stubApi } from "./stubApi";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openDashboard(options: Parameters<typeof stubApi>[0] = {}) {
  const api = stubApi(options);
  const user = userEvent.setup();
  render(<Dashboard />);
  await screen.findByRole("heading", { name: "AAPL · Apple Inc." });
  return { api, user };
}

const visibleSymbols = () =>
  screen.getAllByTestId("watch-row").map((r) => within(r).getAllByRole("cell")[0].textContent);

const pressedRanges = () =>
  within(screen.getByRole("group", { name: "Chart range" }))
    .getAllByRole("button")
    .filter((b) => b.getAttribute("aria-pressed") === "true")
    .map((b) => b.textContent);

describe("Dashboard default state", () => {
  it("shows AAPL · Apple Inc. with 1D pressed (AC 1)", async () => {
    await openDashboard();
    expect(screen.getByRole("button", { name: "1D" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("shows the three index tiles with the feed values (AC 2, 29)", async () => {
    await openDashboard();
    for (const [name, value] of [
      ["S&P 500", "5,482.10"],
      ["NASDAQ Composite", "17,905.37"],
      ["Dow Jones", "38,912.44"],
    ]) {
      const label = screen.getByText(name, { selector: ".stat-label" });
      expect(label.parentElement?.textContent).toContain(value);
    }
  });

  it("shows the feed price in the watchlist row, not the sample one (AC 30)", async () => {
    await openDashboard({ watchlist: [stockRow("AAPL", "Apple Inc.", 250, 1.2)] });
    expect(within(screen.getByTestId("watch-row")).getByText("250.00")).toBeTruthy();
    expect(screen.queryByText("212.45")).toBeNull();
  });

  it("shows feed data in the side panels, not sample content (AC 31)", async () => {
    await openDashboard();
    expect(screen.getByText("Feed headline one")).toBeTruthy();
    expect(screen.getByText("Feed Gainer Co", { exact: false })).toBeTruthy();
    expect(screen.getByText("Feed Loser Co", { exact: false })).toBeTruthy();
    expect(screen.getByText("Zeta Zone", { exact: false })).toBeTruthy();
    expect(screen.queryByText("Northwind Energy", { exact: false })).toBeNull();
  });

  it("links View SIP detail to the SIP screen (AC 12)", async () => {
    await openDashboard();
    expect(screen.getByRole("link", { name: "View SIP detail" }).getAttribute("href")).toBe("/sip");
  });
});

describe("watchlist filters and sorting", () => {
  it("Increase hides rows with a negative change (AC 3)", async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole("button", { name: "Increase" }));
    const symbols = visibleSymbols();
    for (const hidden of ["TSLA", "NVDA", "JPM", "NFLX"]) expect(symbols).not.toContain(hidden);
    expect(symbols).toHaveLength(6);
  });

  it("Decrease after Increase shows only negative rows (AC 4)", async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole("button", { name: "Increase" }));
    await user.click(screen.getByRole("button", { name: "Decrease" }));
    expect(visibleSymbols()).toEqual(["NVDA", "TSLA", "JPM", "NFLX"]);
  });

  it("All after Decrease shows every row (AC 5)", async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole("button", { name: "Decrease" }));
    await user.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getAllByTestId("watch-row")).toHaveLength(10);
  });

  it("Sort price up orders lowest first (AC 6)", async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole("button", { name: "Sort price up" }));
    expect(visibleSymbols()[0]).toBe("NVDA");
    expect(visibleSymbols()[9]).toBe("NFLX");
  });

  it("Sort price down orders highest first (AC 7)", async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole("button", { name: "Sort price down" }));
    expect(visibleSymbols()[0]).toBe("NFLX");
    expect(visibleSymbols()[9]).toBe("NVDA");
  });
});

describe("price panel", () => {
  it("selecting the TSLA row retitles the panel (AC 8)", async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole("row", { name: /TSLA/ }));
    expect(screen.getByRole("heading", { name: "TSLA · Tesla Inc." })).toBeTruthy();
  });

  it("pressing 1W leaves it the only pressed range and requests 1W history (AC 9)", async () => {
    const { user, api } = await openDashboard();
    await user.click(screen.getByRole("button", { name: "1W" }));
    expect(pressedRanges()).toEqual(["1W"]);
    await waitFor(() =>
      expect(api.calls.some((c) => c.url === "/api/stocks/AAPL/history?range=1W")).toBe(true),
    );
  });
});

describe("Add stock", () => {
  it("shows the hint and focuses the symbol search (AC 10, 11)", async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole("button", { name: "Add stock" }));
    expect(
      await screen.findByText("Type a symbol in the search box to add it to your watchlist"),
    ).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Search symbol"));
  });

  it("adds the chosen search result to the watchlist (AC 27)", async () => {
    const { user, api } = await openDashboard();
    await user.type(screen.getByLabelText("Search symbol"), "CR");
    await user.click(await screen.findByRole("button", { name: /CRM/ }));
    expect(await screen.findByRole("row", { name: /CRM/ })).toBeTruthy();
    expect(api.calls).toContainEqual({ url: "/api/watchlist", method: "POST", body: { symbol: "CRM" } });
  });
});

describe("states", () => {
  it("shows the loading state while data is pending (AC 36)", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<Dashboard />);
    const status = screen.getByRole("status", { name: "Loading market data" });
    expect(status).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the error state when the feed cannot be reached (AC 37)", async () => {
    stubApi({ handler: (url) => (url === "/api/market/overview" ? json({ error: "market_data_unavailable" }, 502) : undefined) });
    render(<Dashboard />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Market data could not be loaded");
  });

  it("Try again returns to loading (AC 32)", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<Dashboard />);
    await screen.findByRole("alert");
    // The retry is still in flight when we look.
    fetchMock.mockImplementation(() => new Promise(() => {}));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("status", { name: "Loading market data" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the error again when the retry fails too (AC 33)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const user = userEvent.setup();
    render(<Dashboard />);
    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByRole("status", { name: "Loading market data" })).toBeNull();
  });

  it("recovers when the retry succeeds", async () => {
    let failing = true;
    stubApi({ handler: () => (failing ? json({ error: "market_data_unavailable" }, 502) : undefined) });
    const user = userEvent.setup();
    render(<Dashboard />);
    await screen.findByRole("alert");
    failing = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "AAPL · Apple Inc." })).toBeTruthy();
  });

  it("shows the empty state with Add a stock for an empty watchlist (AC 34)", async () => {
    stubApi({ watchlist: [] });
    render(<Dashboard />);
    expect(await screen.findByText("Your watchlist is empty")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add a stock" })).toBeTruthy();
  });

  it("does not show the empty state when the watchlist has a stock (AC 35)", async () => {
    await openDashboard({ watchlist: [stocks[0]] });
    expect(screen.queryByText("Your watchlist is empty")).toBeNull();
  });
});
