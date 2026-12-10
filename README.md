# testing_prod

## Configuration

| Variable | Used by | Meaning |
|---|---|---|
| `DATABASE_URL` | `apps/api` | PostgreSQL connection string. No default. Without it the API starts with `/health` only (no cart routes). |
| `API_BASE_URL` | `apps/web` | Base URL of the Web API. Defaults to `http://localhost:8081`. |

Create the cart table with `npm run migrate` in `apps/api` (needs `DATABASE_URL`). Roll back with `migrations/001_cart_items.down.sql`.

The cart needs a `menu_items(id, name, price_pence, available)` table from Menu Browsing and a session resolver from the sign-in story (`SessionResolver` in `apps/api/src/auth/session.ts`, passed to `buildApp`).
