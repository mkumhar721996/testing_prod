"use client";

import { useEffect, useState } from "react";
import { getHistory, type Range } from "@/lib/api";
import { formatDelta } from "@/lib/watchlist";
import { LineChart } from "./LineChart";

const RANGES: { id: Range; label: string }[] = [
  { id: "1D", label: "1D" },
  { id: "1W", label: "1W" },
  { id: "1M", label: "1M" },
  { id: "1Y", label: "1Y" },
];

export function PricePanel({ symbol, name, change }: { symbol: string; name: string; change: number }) {
  const [range, setRange] = useState<Range>("1D");
  const [points, setPoints] = useState<number[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setFailed(false);
    getHistory(symbol, range).then(
      (h) => current && setPoints(h.points),
      () => current && (setPoints(null), setFailed(true)),
    );
    return () => {
      current = false;
    };
  }, [symbol, range]);

  return (
    <section className="card stack-sm" aria-labelledby="price-h">
      <div className="cluster cluster-between">
        <h2 id="price-h" className="text-lg">{`${symbol} · ${name}`}</h2>
        <span className={`badge ${change < 0 ? "badge-danger" : "badge-success"}`}>{formatDelta(change)}</span>
      </div>
      <div className="chart-box">
        {points && points.length > 0 ? (
          <LineChart label="Line chart of the selected stock's price" series={[{ id: "price", points }]} />
        ) : (
          <p className="text-sm text-muted">{failed ? "Price history is unavailable." : "Loading price history…"}</p>
        )}
      </div>
      <div className="cluster" role="group" aria-label="Chart range">
        {RANGES.map((r) => (
          <button
            key={r.id}
            className="chip"
            type="button"
            aria-pressed={range === r.id}
            onClick={() => setRange(r.id)}
          >
            {r.label}
          </button>
        ))}
      </div>
    </section>
  );
}
