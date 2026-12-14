import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { InMemoryWatchlistRepository, DEFAULT_WATCHLIST } from '../src/watchlist/repository.js';
import { failingProvider, fakeProvider } from './fakes.js';

describe('default watchlist seed', () => {
  it("holds the ten symbols of the design", async () => {
    expect(await new InMemoryWatchlistRepository().list()).toEqual([
      'AAPL', 'MSFT', 'NVDA', 'TSLA', 'AMZN', 'GOOGL', 'META', 'JPM', 'V', 'NFLX',
    ]);
    expect(DEFAULT_WATCHLIST).toHaveLength(10);
  });
});

describe('GET /api/watchlist', () => {
  it('shows the feed price for a stock (AC 30)', async () => {
    const app = buildApp({ market: fakeProvider(), watchlist: new InMemoryWatchlistRepository(['AAPL']) });
    const res = await app.inject({ method: 'GET', url: '/api/watchlist' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([
      { symbol: 'AAPL', name: 'Apple Inc.', price: 250, change: 1.2, volume: 1_000_000 },
    ]);
    await app.close();
  });

  it('returns an empty list for an empty watchlist (AC 34)', async () => {
    const app = buildApp({ market: fakeProvider(), watchlist: new InMemoryWatchlistRepository([]) });
    const res = await app.inject({ method: 'GET', url: '/api/watchlist' });
    expect(res.json()).toEqual([]);
    await app.close();
  });

  it('answers 502 when the feed is down (AC 37)', async () => {
    const app = buildApp({ market: failingProvider() });
    const res = await app.inject({ method: 'GET', url: '/api/watchlist' });
    expect(res.statusCode).toBe(502);
    expect(res.json()).toEqual({ error: 'market_data_unavailable' });
    await app.close();
  });
});

describe('POST /api/watchlist', () => {
  it('adds a symbol with its feed price and returns 201 (AC 27)', async () => {
    const app = buildApp({ market: fakeProvider(), watchlist: new InMemoryWatchlistRepository(['AAPL']) });
    const res = await app.inject({ method: 'POST', url: '/api/watchlist', payload: { symbol: 'crm' } });
    expect(res.statusCode).toBe(201);
    expect(res.json().symbol).toBe('CRM');
    const list = await app.inject({ method: 'GET', url: '/api/watchlist' });
    const crm = list.json().find((r: { symbol: string }) => r.symbol === 'CRM');
    expect(crm.price).toBe(300.5);
    await app.close();
  });

  it('answers 404 for a symbol the feed does not know', async () => {
    const app = buildApp({ market: fakeProvider(), watchlist: new InMemoryWatchlistRepository([]) });
    const res = await app.inject({ method: 'POST', url: '/api/watchlist', payload: { symbol: 'NOPE' } });
    expect(res.statusCode).toBe(404);
    await app.close();
  });

  it('answers 200 without a second row for a duplicate', async () => {
    const repo = new InMemoryWatchlistRepository(['AAPL']);
    const app = buildApp({ market: fakeProvider(), watchlist: repo });
    const res = await app.inject({ method: 'POST', url: '/api/watchlist', payload: { symbol: 'AAPL' } });
    expect(res.statusCode).toBe(200);
    expect(await repo.list()).toEqual(['AAPL']);
    await app.close();
  });

  it('answers 400 for a missing symbol', async () => {
    const app = buildApp({ market: fakeProvider() });
    const res = await app.inject({ method: 'POST', url: '/api/watchlist', payload: {} });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it.each(['A'.repeat(11), 'AA PL', 'AAPL/../x', 'AAPL?x=1', 'AAÉL'])(
    'answers 400 for the malformed symbol %j without storing it',
    async (symbol) => {
      const repo = new InMemoryWatchlistRepository([]);
      const app = buildApp({ market: fakeProvider(), watchlist: repo });
      const res = await app.inject({ method: 'POST', url: '/api/watchlist', payload: { symbol } });
      expect(res.statusCode).toBe(400);
      expect(await repo.list()).toEqual([]);
      await app.close();
    },
  );
});
