"use client";

import {
  formatDelta,
  formatPrice,
  formatVolume,
  type Filter,
  type SortDir,
  type SortKey,
  type WatchRow,
} from "@/lib/watchlist";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "increase", label: "Increase" },
  { id: "decrease", label: "Decrease" },
];

export interface Sort {
  key: SortKey;
  dir: SortDir;
}

interface Props {
  rows: WatchRow[];
  selected: string;
  filter: Filter;
  sort: Sort | null;
  onFilter: (filter: Filter) => void;
  onSort: (sort: Sort) => void;
  onSelect: (symbol: string) => void;
}

function SortButtons({ column, onSort }: { column: SortKey; onSort: (sort: Sort) => void }) {
  return (
    <span className="sort-pair">
      <button
        className="btn btn-ghost btn-sm"
        type="button"
        aria-label={`Sort ${column} up`}
        onClick={() => onSort({ key: column, dir: "up" })}
      >
        ▲
      </button>
      <button
        className="btn btn-ghost btn-sm"
        type="button"
        aria-label={`Sort ${column} down`}
        onClick={() => onSort({ key: column, dir: "down" })}
      >
        ▼
      </button>
    </span>
  );
}

export function Watchlist({ rows, selected, filter, sort, onFilter, onSort, onSelect }: Props) {
  const ariaSort = (key: SortKey) =>
    sort?.key === key ? (sort.dir === "up" ? "ascending" : "descending") : "none";

  return (
    <section className="stack-sm" aria-labelledby="watchlist-h">
      <div className="cluster cluster-between">
        <h2 id="watchlist-h" className="text-xl">Watchlist</h2>
        <div className="cluster" role="group" aria-label="Filter watchlist">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              className="chip"
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => onFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <div className="table-wrap">
        <table className="table" aria-label="Watchlist with price, change and volume">
          <thead>
            <tr>
              <th scope="col">Symbol</th>
              <th scope="col">Company</th>
              <th scope="col" aria-sort={ariaSort("price")}>
                Price <SortButtons column="price" onSort={onSort} />
              </th>
              <th scope="col" aria-sort={ariaSort("change")}>
                Change <SortButtons column="change" onSort={onSort} />
              </th>
              <th scope="col" className="num">Volume</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.symbol}
                data-testid="watch-row"
                tabIndex={0}
                aria-current={r.symbol === selected ? "true" : undefined}
                onClick={() => onSelect(r.symbol)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(r.symbol);
                  }
                }}
              >
                <td className="symbol">{r.symbol}</td>
                <td>{r.name}</td>
                <td className="num">{formatPrice(r.price)}</td>
                <td className={r.change < 0 ? "loss" : "gain"}>{formatDelta(r.change)}</td>
                <td className="num">{formatVolume(r.volume)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted">Select a row to see its price chart.</p>
    </section>
  );
}
