import Fastify, { type FastifyInstance } from 'fastify';
import { createInMemoryTripRepository } from './trips/repository.js';
import { registerTripRoutes } from './trips/routes.js';
import type { TripRepository } from './trips/types.js';

export function buildApp(opts: { trips?: TripRepository } = {}): FastifyInstance {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

  // The web app is served from another origin, so the browser needs CORS headers.
  const allowedOrigin = process.env.WEB_ORIGIN ?? '*';
  app.addHook('onRequest', async (req, reply) => {
    reply.header('access-control-allow-origin', allowedOrigin);
    if (req.method === 'OPTIONS') {
      reply
        .header('access-control-allow-methods', 'GET,POST,OPTIONS')
        .header('access-control-allow-headers', 'content-type')
        .code(204)
        .send();
    }
  });

  app.setErrorHandler((error, _req, reply) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    reply.code(status).send({ message: status < 500 ? (error as Error).message : 'Internal server error' });
  });

  app.get('/health', async () => ({ status: 'ok' }));
  registerTripRoutes(app, opts.trips ?? createInMemoryTripRepository());

  return app;
}
