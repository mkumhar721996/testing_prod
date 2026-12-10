import { buildApp, type AppDeps } from './app.js';
import { createPgCartRepository } from './cart/repository.js';
import { createPool } from './db/pool.js';
import { createPgMenuCatalogue } from './menu/catalogue.js';

const host = process.env.HOST ?? '0.0.0.0';
const port = Number(process.env.PORT ?? 3000);

// Without DATABASE_URL the API still starts (health only), without cart routes.
const databaseUrl = process.env.DATABASE_URL;
const deps: Partial<AppDeps> = {};
if (databaseUrl) {
  const pool = createPool(databaseUrl);
  deps.cart = createPgCartRepository(pool);
  deps.catalogue = createPgMenuCatalogue(pool);
  // Sign-in story: supply `deps.sessions` (a SessionResolver) here once it lands.
}

const app = buildApp(deps);

app.listen({ host, port }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
