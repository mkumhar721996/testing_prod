import { describe, expect, it } from "vitest";
import { filterRows, formatDelta, formatPrice, formatVolume, sortRows, type WatchRow } from "@/lib/watchlist";

const row = (symbol: string, price: number, change: number): WatchRow => ({
  symbol,
  name: `${symbol} Inc.`,
  price,
  change,
  volume: 1_000_000,
});

const rows = [
  row("AAPL", 212.45, 1.2),
  row("NVDA", 118.9, -0.4),
  row("TSLA", 247.31, -2.1),
  row("FLAT", 50, 0),
  row("JPM", 241.05, -0.7),
  row("NFLX", 934.15, -1.3),
];

describe("filterRows", () => {
  it("keeps every row for all (AC 5)", () => {
    expect(filterRows(rows, "all")).toHaveLength(rows.length);
  });

  it("keeps rows with a change of zero or more for increase (AC 3)", () => {
    const result = filterRows(rows, "increase");
    expect(result.every((r) => r.change >= 0)).toBe(true);
    expect(result.map((r) => r.symbol)).toEqual(["AAPL", "FLAT"]);
  });

  it("keeps only negative changes for decrease (AC 4)", () => {
    expect(filterRows(rows, "decrease").map((r) => r.symbol)).toEqual(["NVDA", "TSLA", "JPM", "NFLX"]);
  });
});

describe("sortRows", () => {
  const prices = rows.map((r) => r.price);

  it("orders lowest to highest price for up (AC 6)", () => {
    expect(sortRows(rows, "price", "up").map((r) => r.price)).toEqual([...prices].sort((a, b) => a - b));
  });

  it("orders highest to lowest price for down (AC 7)", () => {
    expect(sortRows(rows, "price", "down").map((r) => r.price)).toEqual([...prices].sort((a, b) => b - a));
  });

  it("sorts by change and does not mutate its input", () => {
    const copy = [...rows];
    expect(sortRows(rows, "change", "up")[0].symbol).toBe("TSLA");
    expect(rows).toEqual(copy);
  });
});

describe("formatting", () => {
  it("formats a delta with sign and a true minus", () => {
    expect(formatDelta(1.2)).toBe("+1.2%");
    expect(formatDelta(0)).toBe("+0.0%");
    expect(formatDelta(-2.1)).toBe("−2.1%");
  });

  it("formats price with thousands separators and two decimals", () => {
    expect(formatPrice(250)).toBe("250.00");
    expect(formatPrice(17905.37)).toBe("17,905.37");
  });

  it("formats volume in millions", () => {
    expect(formatVolume(48_300_000)).toBe("48.3M");
  });
});
