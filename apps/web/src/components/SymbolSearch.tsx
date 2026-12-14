"use client";

import { useState, type ChangeEvent, type Ref } from "react";
import { searchSymbols, type SymbolMatch } from "@/lib/api";
import { Icon } from "./Icon";

export function SymbolSearch({
  inputRef,
  onChoose,
}: {
  inputRef: Ref<HTMLInputElement>;
  onChoose: (symbol: string) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SymbolMatch[]>([]);

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);
    if (q.trim() === "") {
      setResults([]);
      return;
    }
    try {
      const found = await searchSymbols(q.trim());
      // Ignore a reply for text the user has since changed.
      if (e.target.value === q) setResults(found);
    } catch {
      setResults([]);
    }
  }

  async function choose(symbol: string) {
    setQuery("");
    setResults([]);
    await onChoose(symbol);
  }

  return (
    <div className="search-field">
      <Icon name="search" />
      <input
        ref={inputRef}
        className="input"
        type="search"
        placeholder="Search symbol"
        aria-label="Search symbol"
        autoComplete="off"
        value={query}
        onChange={onChange}
      />
      {results.length > 0 && (
        <ul className="search-results card" aria-label="Symbol results">
          {results.map((r) => (
            <li key={r.symbol}>
              <button className="btn btn-ghost" type="button" onClick={() => choose(r.symbol)}>
                <span className="symbol">{r.symbol}</span> {r.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
