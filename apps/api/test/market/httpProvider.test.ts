import { describe, expect, it } from 'vitest';
import { HttpMarketDataProvider } from '../../src/market/httpProvider.js';
import { FeedUnavailableError } from '../../src/market/provider.js';

function provider(fetchImpl: typeof fetch) {
  return new HttpMarketDataProvider({ baseUrl: 'http://feed.test', apiKey: 'fake-api-key', fetchImpl });
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('HttpMarketDataProvider', () => {
  it('maps a valid indices payload to numeric IndexQuote values', async () => {
    const calls: Array<{ url: string; headers: HeadersInit | undefined }> = [];
    const p = provider(async (url, init) => {
      calls.push({ url: String(url), headers: init?.headers });
      return jsonResponse([{ name: 'S&P 500', value: '5482.10', change: 0.82 }]);
    });
    const indices = await p.indices();
    expect(indices).toEqual([{ name: 'S&P 500', value: 5482.1, change: 0.82 }]);
    expect(calls[0].url).toBe('http://feed.test/indices');
    expect(calls[0].headers).toMatchObject({ authorization: 'Bearer fake-api-key' });
  });

  it('requests quotes for the given symbols and history for a range', async () => {
    const urls: string[] = [];
    const p = provider(async (url) => {
      urls.push(String(url));
      return String(url).includes('/history/')
        ? jsonResponse({ points: [1, 2, 3] })
        : jsonResponse([{ symbol: 'AAPL', name: 'Apple Inc.', price: 250, change: 1.2, volume: 48300000 }]);
    });
    expect(await p.quotes(['AAPL', 'MSFT'])).toHaveLength(1);
    expect(await p.history('AAPL', '1W')).toEqual([1, 2, 3]);
    expect(urls).toEqual([
      'http://feed.test/quotes?symbols=AAPL%2CMSFT',
      'http://feed.test/history/AAPL?range=1W',
    ]);
  });

  it('returns no quotes without calling the feed for an empty symbol list', async () => {
    const p = provider(async () => {
      throw new Error('should not be called');
    });
    expect(await p.quotes([])).toEqual([]);
  });

  it('throws FeedUnavailableError when the connection is refused', async () => {
    const p = provider(async () => {
      throw new TypeError('fetch failed');
    });
    await expect(p.indices()).rejects.toBeInstanceOf(FeedUnavailableError);
  });

  it('throws FeedUnavailableError on a non-2xx response', async () => {
    const p = provider(async () => jsonResponse({}, 503));
    await expect(p.news()).rejects.toBeInstanceOf(FeedUnavailableError);
  });

  it('throws FeedUnavailableError on a malformed payload', async () => {
    const p = provider(async () => jsonResponse({ nope: true }));
    await expect(p.indices()).rejects.toBeInstanceOf(FeedUnavailableError);
  });

  it('throws FeedUnavailableError when no base URL is configured', async () => {
    const p = new HttpMarketDataProvider({ baseUrl: undefined });
    await expect(p.ipos()).rejects.toBeInstanceOf(FeedUnavailableError);
  });
});
