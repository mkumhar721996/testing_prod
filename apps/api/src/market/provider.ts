import type { IndexQuote, Ipo, NewsItem, Quote, Range, SymbolMatch } from './types.js';

export interface MarketDataProvider {
  indices(): Promise<IndexQuote[]>;
  quotes(symbols: string[]): Promise<Quote[]>;
  searchSymbols(q: string): Promise<SymbolMatch[]>;
  history(symbol: string, range: Range): Promise<number[]>;
  movers(): Promise<{ gainers: Quote[]; losers: Quote[] }>;
  news(): Promise<NewsItem[]>;
  ipos(): Promise<Ipo[]>;
}

/** The market data feed cannot be reached or returned something unusable. */
export class FeedUnavailableError extends Error {
  constructor(message = 'Market data feed unavailable', options?: ErrorOptions) {
    super(message, options);
    this.name = 'FeedUnavailableError';
  }
}
