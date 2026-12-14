import Fastify, { type FastifyInstance } from 'fastify';
import { authHook } from './auth/plugin.js';
import { registerEmployeeRoutes } from './employees/routes.js';
import type { EmployeeRepository } from './employees/repository.js';
import { PgEmployeeRepository } from './employees/pg-repository.js';
import { getPool } from './db/pool.js';

export interface AppDeps {
  employees?: EmployeeRepository;
  authSecret?: string;
}

export function buildApp(deps: AppDeps = {}): FastifyInstance {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

  const secret = deps.authSecret ?? process.env.AUTH_JWT_SECRET;
  const employees = deps.employees ?? new PgEmployeeRepository(getPool());

  app.get('/health', async () => ({ status: 'ok' }));

  // Without a secret every protected route answers 401 (fail closed); server.ts refuses to start.
  app.addHook('onRequest', authHook(secret ?? ''));
  registerEmployeeRoutes(app, employees);

  return app;
}
