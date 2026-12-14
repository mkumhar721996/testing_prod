import { defineConfig } from "@playwright/test";

const port = 3100;
const apiPort = 3101;

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: [
    {
      command: "npx tsx src/server.ts",
      cwd: "../api",
      env: { HOST: "127.0.0.1", PORT: String(apiPort), NODE_ENV: "test" },
      url: `http://127.0.0.1:${apiPort}/health`,
      reuseExistingServer: false,
    },
    {
      command: `npm run build && npm run start -- --hostname 127.0.0.1 --port ${port}`,
      env: { NEXT_PUBLIC_API_URL: `http://127.0.0.1:${apiPort}` },
      url: `http://127.0.0.1:${port}`,
      reuseExistingServer: false,
      timeout: 300_000,
    },
  ],
});
