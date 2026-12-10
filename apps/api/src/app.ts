import Fastify, { type FastifyInstance } from 'fastify';
import { registerCartRoutes, type CartDeps } from './cart/routes.js';
import { registerCheckoutRoutes } from './checkout/routes.js';

export type AppDeps = CartDeps;

/** Cart and checkout routes register only when every dependency they need is supplied. */
export function buildApp(deps: Partial<AppDeps> = {}): FastifyInstance {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

  app.get('/health', async () => ({ status: 'ok' }));

  const { cart, catalogue, sessions } = deps;
  if (cart && catalogue && sessions) {
    registerCartRoutes(app, { cart, catalogue, sessions });
    registerCheckoutRoutes(app, { cart, catalogue, sessions });
  }

  return app;
}
