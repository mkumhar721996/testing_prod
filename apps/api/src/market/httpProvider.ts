import { FeedUnavailableError, type MarketDataProvider } from './provider.js';
import type { IndexQuote, Ipo, NewsItem, Quote, Range, SymbolMatch } from './types.js';

export interface HttpProviderOptions {
  baseUrl: string | undefined;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}

const TIMEOUT_MS = 5000;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function num(v: unknown): number {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new FeedUnavailableError('Malformed market data');
  return n;
}

function str(v: unknown): string {
  if (typeof v !== 'string') throw new FeedUnavailableError('Malformed market data');
  return v;
}

function list<T>(v: unknown, map: (item: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(v)) throw new FeedUnavailableError('Malformed market data');
  return v.map((item) => {
    if (!isRecord(item)) throw new FeedUnavailableError('Malformed market data');
    return map(item);
  });
}

const toQuote = (r: Record<string, unknown>): Quote => ({
  symbol: str(r.symbol),
  name: str(r.name),
  price: num(r.price),
  change: num(r.change),
  volume: num(r.volume),
});

/**
 * Vendor-neutral JSON contract, relative to MARKET_DATA_BASE_URL:
 * /indices, /quotes?symbols=, /search?q=, /history/:symbol?range=, /movers, /news, /ipos.
 */
export class HttpMarketDataProvider implements MarketDataProvider {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: HttpProviderOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async get(path: string): Promise<unknown> {
    const { baseUrl, apiKey } = this.options;
    if (!baseUrl) throw new FeedUnavailableError('MARKET_DATA_BASE_URL is not configured');
    const headers: Record<string, string> = { accept: 'application/json' };
    if (apiKey) headers.authorization = `Bearer ${apiKey}`;
    let res: Response;
    try {
      res = await this.fetchImpl(`${baseUrl.replace(/\/$/, '')}${path}`, {
        headers,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new FeedUnavailableError('Market data feed unreachable', { cause: err });
    }
    if (!res.ok) throw new FeedUnavailableError(`Market data feed responded ${res.status}`);
    try {
      return await res.json();
    } catch (err) {
      throw new FeedUnavailableError('Market data feed returned invalid JSON', { cause: err });
    }
  }

  async indices(): Promise<IndexQuote[]> {
    return list(await this.get('/indices'), (r) => ({ name: str(r.name), value: num(r.value), change: num(r.change) }));
  }

  async quotes(symbols: string[]): Promise<Quote[]> {
    if (symbols.length === 0) return [];
    return list(await this.get(`/quotes?symbols=${encodeURIComponent(symbols.join(','))}`), toQuote);
  }

  async searchSymbols(q: string): Promise<SymbolMatch[]> {
    return list(await this.get(`/search?q=${encodeURIComponent(q)}`), (r) => ({
      symbol: str(r.symbol),
      name: str(r.name),
    }));
  }

  async history(symbol: string, range: Range): Promise<number[]> {
    const body = await this.get(`/history/${encodeURIComponent(symbol)}?range=${range}`);
    if (!isRecord(body) || !Array.isArray(body.points)) throw new FeedUnavailableError('Malformed market data');
    return body.points.map(num);
  }

  async movers(): Promise<{ gainers: Quote[]; losers: Quote[] }> {
    const body = await this.get('/movers');
    if (!isRecord(body)) throw new FeedUnavailableError('Malformed market data');
    return { gainers: list(body.gainers, toQuote), losers: list(body.losers, toQuote) };
  }

  async news(): Promise<NewsItem[]> {
    return list(await this.get('/news'), (r) => ({ title: str(r.title) }));
  }

  async ipos(): Promise<Ipo[]> {
    return list(await this.get('/ipos'), (r) => ({
      symbol: str(r.symbol),
      name: str(r.name),
      date: str(r.date),
      priceRange: str(r.priceRange),
    }));
  }
}
