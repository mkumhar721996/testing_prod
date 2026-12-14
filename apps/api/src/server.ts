import { buildApp } from './app.js';

const host = process.env.HOST ?? '0.0.0.0';
const port = Number(process.env.PORT ?? 3000);

for (const name of ['DATABASE_URL', 'AUTH_JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`${name} is required`);
    process.exit(1);
  }
}

const app = buildApp();

app.listen({ host, port }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
