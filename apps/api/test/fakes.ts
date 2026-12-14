import { FeedUnavailableError, type MarketDataProvider } from '../src/market/provider.js';
import type { Quote } from '../src/market/types.js';

export const quote = (symbol: string, price: number, change = 1, name = `${symbol} Corp.`): Quote => ({
  symbol,
  name,
  price,
  change,
  volume: 1_000_000,
});

export function fakeProvider(overrides: Partial<MarketDataProvider> = {}): MarketDataProvider {
  const catalog = [quote('AAPL', 250, 1.2, 'Apple Inc.'), quote('CRM', 300.5, 0.4, 'Salesforce Inc.')];
  return {
    indices: async () => [
      { name: 'S&P 500', value: 5482.1, change: 0.82 },
      { name: 'NASDAQ Composite', value: 17905.37, change: 1.14 },
      { name: 'Dow Jones', value: 38912.44, change: -0.21 },
    ],
    quotes: async (symbols) => catalog.filter((q) => symbols.includes(q.symbol)),
    searchSymbols: async (q) =>
      catalog
        .filter((c) => c.symbol.startsWith(q.toUpperCase()))
        .map(({ symbol, name }) => ({ symbol, name })),
    history: async () => [1, 2, 3],
    movers: async () => ({ gainers: [quote('GAIN', 10, 5)], losers: [quote('LOSE', 10, -5)] }),
    news: async () => [{ title: 'Feed headline' }],
    ipos: async () => [{ symbol: 'ZZZ', name: 'Zeta Zone', date: 'Feb 2', priceRange: '$10–$12' }],
    ...overrides,
  };
}

export function failingProvider(): MarketDataProvider {
  const fail = async (): Promise<never> => {
    throw new FeedUnavailableError();
  };
  return {
    indices: fail,
    quotes: fail,
    searchSymbols: fail,
    history: fail,
    movers: fail,
    news: fail,
    ipos: fail,
  };
}
