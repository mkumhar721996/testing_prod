import type { FastifyInstance } from 'fastify';
import { FeedUnavailableError, type MarketDataProvider } from '../market/provider.js';
import { RANGES, type Range } from '../market/types.js';

export function registerMarketRoutes(app: FastifyInstance, market: MarketDataProvider): void {
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof FeedUnavailableError) {
      return reply.code(502).send({ error: 'market_data_unavailable' });
    }
    return reply.send(err);
  });

  app.get('/api/market/overview', async () => {
    const [indices, movers, news, ipos] = await Promise.all([
      market.indices(),
      market.movers(),
      market.news(),
      market.ipos(),
    ]);
    return { indices, gainers: movers.gainers, losers: movers.losers, news, ipos, asOf: new Date().toISOString() };
  });

  app.get<{ Querystring: { q?: string } }>('/api/symbols', async (req) => {
    const q = (req.query.q ?? '').trim();
    return q === '' ? [] : market.searchSymbols(q);
  });

  app.get<{ Params: { symbol: string }; Querystring: { range?: string } }>(
    '/api/stocks/:symbol/history',
    async (req, reply) => {
      const range = req.query.range as Range;
      if (!RANGES.includes(range)) return reply.code(400).send({ error: 'invalid_range' });
      const symbol = req.params.symbol.toUpperCase();
      return { symbol, range, points: await market.history(symbol, range) };
    },
  );
}
