"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { addToWatchlist, getOverview, getWatchlist, type Mover, type Overview } from "@/lib/api";
import {
  filterRows,
  formatDelta,
  formatPrice,
  sortRows,
  type Filter,
  type WatchRow,
} from "@/lib/watchlist";
import { Icon } from "./Icon";
import { PricePanel } from "./PricePanel";
import { SymbolSearch } from "./SymbolSearch";
import { Toast, useToast } from "./Toast";
import { Watchlist, type Sort } from "./Watchlist";

type Status = "loading" | "error" | "ready";

const DEFAULT_SYMBOL = "AAPL";
const ADD_HINT = "Type a symbol in the search box to add it to your watchlist";

function lastUpdated(asOf: string): string {
  const time = new Date(asOf).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });
  return `Last updated ${time} ET. Prices may be delayed.`;
}

const tone = (change: number) => (change < 0 ? "loss" : "gain");

function MoverList({ title, movers }: { title: string; movers: Mover[] }) {
  return (
    <section className="card stack-sm">
      <h2 className="text-lg">{title}</h2>
      <div className="panel-list">
        {movers.map((m) => (
          <div className="list-row" key={m.symbol}>
            <span>
              <span className="symbol">{m.symbol}</span> {m.name}
            </span>
            <span className={tone(m.change)}>{formatDelta(m.change)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Loading() {
  return (
    <div className="stack-lg" aria-busy="true">
      <div className="grid-auto">
        <div className="skeleton tile-skeleton" />
        <div className="skeleton tile-skeleton" />
        <div className="skeleton tile-skeleton" />
      </div>
      <div className="stack-sm" role="status" aria-label="Loading market data">
        <div className="skeleton row-skeleton" />
        <div className="skeleton row-skeleton" />
        <div className="skeleton row-skeleton" />
        <div className="skeleton row-skeleton" />
      </div>
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="stack-lg">
      <div className="alert alert-danger" role="alert">
        <div className="stack-sm">
          <strong>Market data could not be loaded</strong>
          <span>We could not reach the price feed. Your watchlist is safe. Try again in a moment.</span>
        </div>
      </div>
      <div>
        <button className="btn btn-primary" type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-state card">
      <h2 className="text-xl">Your watchlist is empty</h2>
      <p>Stocks you follow appear here with their price and daily change. Search for a symbol to start following it.</p>
      <button className="btn btn-primary" type="button" onClick={onAdd}>
        Add a stock
      </button>
    </div>
  );
}

export function Dashboard() {
  const [status, setStatus] = useState<Status>("loading");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [rows, setRows] = useState<WatchRow[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort | null>(null);
  const [selected, setSelected] = useState(DEFAULT_SYMBOL);
  const [toast, showToast] = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const request = useRef(0);

  const load = useCallback(() => {
    const id = ++request.current;
    setStatus("loading");
    Promise.all([getOverview(), getWatchlist()]).then(
      ([o, w]) => {
        if (id !== request.current) return;
        setOverview(o);
        setRows(w);
        setStatus("ready");
      },
      () => id === request.current && setStatus("error"),
    );
  }, []);

  useEffect(() => {
    load();
    return () => {
      request.current++;
    };
  }, [load]);

  const promptAdd = useCallback(() => {
    showToast(ADD_HINT);
    searchRef.current?.focus();
  }, [showToast]);

  const addSymbol = useCallback(
    async (symbol: string) => {
      try {
        const added = await addToWatchlist(symbol);
        setRows((prev) => (prev.some((r) => r.symbol === added.symbol) ? prev : [...prev, added]));
      } catch {
        showToast(`Could not add ${symbol} to your watchlist`);
      }
    },
    [showToast],
  );

  const visible = (() => {
    const filtered = filterRows(rows, filter);
    return sort ? sortRows(filtered, sort.key, sort.dir) : filtered;
  })();
  const current = rows.find((r) => r.symbol === selected) ?? rows[0];

  return (
    <div className="page stack-lg">
      <div className="toolbar">
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb">
            <li>Overview</li>
            <li aria-current="page">Stock market dashboard</li>
          </ol>
        </nav>
        <span className="toolbar-spacer" />
        <SymbolSearch inputRef={searchRef} onChoose={addSymbol} />
        <button className="btn btn-primary" type="button" onClick={promptAdd}>
          <Icon name="plus" />
          Add stock
        </button>
      </div>

      <div className="page-header">
        <div className="stack-sm">
          <h1 className="page-title">Stock market dashboard</h1>
          {status === "ready" && overview && <p className="text-muted text-sm">{lastUpdated(overview.asOf)}</p>}
        </div>
      </div>

      {status === "loading" && <Loading />}
      {status === "error" && <ErrorState onRetry={load} />}
      {status === "ready" && overview && rows.length === 0 && <EmptyState onAdd={promptAdd} />}
      {status === "ready" && overview && rows.length > 0 && current && (
        <div className="stack-lg">
          <div className="grid-auto">
            {overview.indices.map((i) => (
              <div className="card stat" key={i.name}>
                <span className="stat-label">{i.name}</span>
                <span className="stat-value">{formatPrice(i.value)}</span>
                <span className={`stat-delta ${tone(i.change)}`}>{formatDelta(i.change, 2)} today</span>
              </div>
            ))}
          </div>

          <div className="dash-body">
            <Watchlist
              rows={visible}
              selected={current.symbol}
              filter={filter}
              sort={sort}
              onFilter={setFilter}
              onSort={setSort}
              onSelect={setSelected}
            />

            <div className="stack">
              <PricePanel symbol={current.symbol} name={current.name} change={current.change} />

              <section className="card stack-sm">
                <h2 className="text-lg">Market news</h2>
                <ul className="news-list">
                  {overview.news.map((n) => (
                    <li key={n.title}>{n.title}</li>
                  ))}
                </ul>
              </section>

              <MoverList title="Top gainers" movers={overview.gainers} />
              <MoverList title="Top losers" movers={overview.losers} />

              <section className="card stack-sm">
                <h2 className="text-lg">Upcoming IPOs</h2>
                <div className="panel-list">
                  {overview.ipos.map((ipo) => (
                    <div className="list-row" key={ipo.symbol}>
                      <span>
                        <span className="symbol">{ipo.symbol}</span> {ipo.name}
                      </span>
                      <span className="text-muted text-sm">{`${ipo.date}, ${ipo.priceRange}`}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card stack-sm">
                <h2 className="text-lg">Your SIP plans</h2>
                <p className="text-muted text-sm">Monthly SIP in Index Growth Fund. Next debit Jan 5.</p>
                <Link className="btn btn-secondary" href="/sip">
                  View SIP detail
                </Link>
              </section>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast} />
    </div>
  );
}
