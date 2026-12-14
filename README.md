# testing_prod

## Employee records: configuration

Web API (`apps/api`):

- `DATABASE_URL`: PostgreSQL connection string. No default; the API refuses to start without it.
- `AUTH_JWT_SECRET`: shared secret for the HS256 bearer tokens (`sub` = actor id, `role` = `hr_admin`, `manager` or `employee`). No default; the API refuses to start without it. Issuing tokens is out of scope for this release.

Provisioning order: `npm run migrate`, then `npm run seed:root` (creates the first, manager-less employee so the first real record has a manager to choose; safe to re-run), then deploy the API, then the web app.

Web App (`apps/web`):

- `API_BASE_URL`: base URL of the Web API (default `http://127.0.0.1:8081`).
- The bearer token is read from the per-user `session` cookie. With no cookie the API answers 401. Sign-in itself is out of scope for this release.
- `API_TOKEN`: development-only fallback bearer token when there is no `session` cookie. It is ignored when `NODE_ENV=production`; never set it as a shared identity in a deployment.
