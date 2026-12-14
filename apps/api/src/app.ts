import Fastify, { type FastifyInstance } from 'fastify';
import { HttpMarketDataProvider } from './market/httpProvider.js';
import type { MarketDataProvider } from './market/provider.js';
import { registerMarketRoutes } from './routes/market.js';
import { registerSipRoutes } from './routes/sip.js';
import { registerWatchlistRoutes } from './routes/watchlist.js';
import { InMemorySipRepository, type SipRepository } from './sip/repository.js';
import { InMemoryWatchlistRepository, type WatchlistRepository } from './watchlist/repository.js';

export interface AppDeps {
  market?: MarketDataProvider;
  watchlist?: WatchlistRepository;
  sip?: SipRepository;
}

export function buildApp(deps: AppDeps = {}): FastifyInstance {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

  const market =
    deps.market ??
    new HttpMarketDataProvider({
      baseUrl: process.env.MARKET_DATA_BASE_URL,
      apiKey: process.env.MARKET_DATA_API_KEY,
    });

  app.get('/health', async () => ({ status: 'ok' }));

  registerMarketRoutes(app, market);
  registerWatchlistRoutes(app, market, deps.watchlist ?? new InMemoryWatchlistRepository());
  registerSipRoutes(app, deps.sip ?? new InMemorySipRepository());

  return app;
}
