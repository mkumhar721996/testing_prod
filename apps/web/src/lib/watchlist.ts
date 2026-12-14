export interface WatchRow {
  symbol: string;
  name: string;
  price: number;
  /** Percent change today. */
  change: number;
  volume: number;
}

export type Filter = "all" | "increase" | "decrease";
export type SortKey = "price" | "change";
export type SortDir = "up" | "down";

export function filterRows(rows: WatchRow[], filter: Filter): WatchRow[] {
  if (filter === "increase") return rows.filter((r) => r.change >= 0);
  if (filter === "decrease") return rows.filter((r) => r.change < 0);
  return rows;
}

export function sortRows(rows: WatchRow[], key: SortKey, dir: SortDir): WatchRow[] {
  const sign = dir === "up" ? 1 : -1;
  return [...rows].sort((a, b) => (a[key] - b[key]) * sign);
}

export function formatDelta(change: number, digits = 1): string {
  const text = Math.abs(change).toFixed(digits);
  return change < 0 ? `−${text}%` : `+${text}%`;
}

export function formatPrice(value: number): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatVolume(volume: number): string {
  return `${(volume / 1_000_000).toFixed(1)}M`;
}
