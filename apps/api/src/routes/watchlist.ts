import type { FastifyInstance } from 'fastify';
import type { MarketDataProvider } from '../market/provider.js';
import type { WatchlistRepository } from '../watchlist/repository.js';

const SYMBOL_PATTERN = /^[A-Z0-9.-]{1,10}$/;

export function registerWatchlistRoutes(
  app: FastifyInstance,
  market: MarketDataProvider,
  watchlist: WatchlistRepository,
): void {
  app.get('/api/watchlist', async () => {
    const symbols = await watchlist.list();
    const quotes = await market.quotes(symbols);
    return symbols.flatMap((s) => quotes.filter((q) => q.symbol === s));
  });

  app.post('/api/watchlist', async (req, reply) => {
    const raw = (req.body as { symbol?: unknown } | null)?.symbol;
    const symbol = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
    if (symbol === '') return reply.code(400).send({ error: 'symbol_required' });
    if (!SYMBOL_PATTERN.test(symbol)) return reply.code(400).send({ error: 'invalid_symbol' });

    const [row] = await market.quotes([symbol]);
    if (!row) return reply.code(404).send({ error: 'unknown_symbol' });

    const existed = await watchlist.has(symbol);
    await watchlist.add(symbol);
    return reply.code(existed ? 200 : 201).send(row);
  });
}
