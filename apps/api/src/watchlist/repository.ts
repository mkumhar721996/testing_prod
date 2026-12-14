export interface WatchlistRepository {
  list(): Promise<string[]>;
  has(symbol: string): Promise<boolean>;
  add(symbol: string): Promise<void>;
}

export const DEFAULT_WATCHLIST: readonly string[] = [
  'AAPL', 'MSFT', 'NVDA', 'TSLA', 'AMZN', 'GOOGL', 'META', 'JPM', 'V', 'NFLX',
];

/** In-memory store until the PostgreSQL follow-up story (ADR-0003). */
export class InMemoryWatchlistRepository implements WatchlistRepository {
  private readonly symbols: string[];

  constructor(initial: readonly string[] = DEFAULT_WATCHLIST) {
    this.symbols = [...initial];
  }

  async list(): Promise<string[]> {
    return [...this.symbols];
  }

  async has(symbol: string): Promise<boolean> {
    return this.symbols.includes(symbol);
  }

  async add(symbol: string): Promise<void> {
    if (!this.symbols.includes(symbol)) this.symbols.push(symbol);
  }
}
