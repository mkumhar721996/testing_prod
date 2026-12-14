import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { failingProvider, fakeProvider } from './fakes.js';

describe('GET /api/market/overview', () => {
  it('returns the index values, movers, news and IPOs from the feed (AC 2, 29, 31)', async () => {
    const app = buildApp({ market: fakeProvider() });
    const res = await app.inject({ method: 'GET', url: '/api/market/overview' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.indices.map((i: { name: string }) => i.name)).toEqual(['S&P 500', 'NASDAQ Composite', 'Dow Jones']);
    expect(body.indices.map((i: { value: number }) => i.value)).toEqual([5482.1, 17905.37, 38912.44]);
    expect(body.gainers.map((q: { symbol: string }) => q.symbol)).toEqual(['GAIN']);
    expect(body.losers.map((q: { symbol: string }) => q.symbol)).toEqual(['LOSE']);
    expect(body.news).toEqual([{ title: 'Feed headline' }]);
    expect(body.ipos[0].name).toBe('Zeta Zone');
    expect(typeof body.asOf).toBe('string');
    await app.close();
  });

  it('answers 502 market_data_unavailable when the feed is down (AC 37)', async () => {
    const app = buildApp({ market: failingProvider() });
    const res = await app.inject({ method: 'GET', url: '/api/market/overview' });
    expect(res.statusCode).toBe(502);
    expect(res.json()).toEqual({ error: 'market_data_unavailable' });
    await app.close();
  });
});

describe('GET /api/stocks/:symbol/history', () => {
  it('returns the points for the requested range (AC 9)', async () => {
    const seen: string[] = [];
    const app = buildApp({
      market: fakeProvider({
        history: async (symbol, range) => {
          seen.push(`${symbol}:${range}`);
          return [4, 5, 6];
        },
      }),
    });
    const res = await app.inject({ method: 'GET', url: '/api/stocks/AAPL/history?range=1W' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ symbol: 'AAPL', range: '1W', points: [4, 5, 6] });
    expect(seen).toEqual(['AAPL:1W']);
    await app.close();
  });

  it('rejects an unknown range with 400', async () => {
    const app = buildApp({ market: fakeProvider() });
    const res = await app.inject({ method: 'GET', url: '/api/stocks/AAPL/history?range=5Y' });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it('answers 502 when the feed is down', async () => {
    const app = buildApp({ market: failingProvider() });
    const res = await app.inject({ method: 'GET', url: '/api/stocks/AAPL/history?range=1D' });
    expect(res.statusCode).toBe(502);
    await app.close();
  });
});

describe('GET /api/symbols', () => {
  it('returns matching symbols', async () => {
    const app = buildApp({ market: fakeProvider() });
    const res = await app.inject({ method: 'GET', url: '/api/symbols?q=CR' });
    expect(res.json()).toEqual([{ symbol: 'CRM', name: 'Salesforce Inc.' }]);
    await app.close();
  });

  it('returns an empty list for a blank query without calling the feed', async () => {
    const app = buildApp({ market: failingProvider() });
    const res = await app.inject({ method: 'GET', url: '/api/symbols?q=' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
    await app.close();
  });
});
