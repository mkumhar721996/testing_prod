export type Range = '1D' | '1W' | '1M' | '1Y';

export const RANGES: readonly Range[] = ['1D', '1W', '1M', '1Y'];

export interface IndexQuote {
  name: string;
  value: number;
  /** Percent change today. */
  change: number;
}

export interface Quote {
  symbol: string;
  name: string;
  price: number;
  /** Percent change today. */
  change: number;
  volume: number;
}

export interface SymbolMatch {
  symbol: string;
  name: string;
}

export interface NewsItem {
  title: string;
}

export interface Ipo {
  symbol: string;
  name: string;
  date: string;
  priceRange: string;
}
