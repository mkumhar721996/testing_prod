import { defineConfig } from "@playwright/test";

const port = 3100;
const apiPort = 8091;
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
// Unsigned token: the stub API does not verify it, the web app only reads the role claim.
const hrToken = `${b64({ alg: "none" })}.${b64({ sub: "hr-1", role: "hr_admin" })}.x`;

export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    storageState: {
      cookies: [
        { name: "session", value: hrToken, domain: "127.0.0.1", path: "/", expires: -1, httpOnly: true, secure: false, sameSite: "Lax" },
      ],
      origins: [],
    },
  },
  webServer: [
    {
      command: "node tests/e2e/stub-api.mjs",
      url: `http://127.0.0.1:${apiPort}/departments`,
      reuseExistingServer: false,
    },
    {
      command: `npm run build && npm run start -- --hostname 127.0.0.1 --port ${port}`,
      url: `http://127.0.0.1:${port}`,
      reuseExistingServer: false,
      timeout: 300_000,
      env: { API_BASE_URL: `http://127.0.0.1:${apiPort}` },
    },
  ],
});
