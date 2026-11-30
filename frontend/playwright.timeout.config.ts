import { defineConfig, devices } from "@playwright/test";

/**
 * Time-budget suite (story 2.3, AD-14): the production frontend behind a fake backend that
 * answers slowly, never, with an error status or by dropping the socket. Proves the chain
 * backend 60 s < Next proxyTimeout 75 s < fetch 90 s in a real browser. Takes about 3 min, so
 * it is kept out of the default suite. Never calls Claude.
 *
 * The rewrite target is fixed at build time, so the fake backend sits on the default
 * 127.0.0.1:8000. A server already listening on 3000 or 8000 is never reused.
 */
export default defineConfig({
  testDir: "./e2e-timeout",
  testMatch: "**/*.spec.ts",
  forbidOnly: true,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  timeout: 150_000,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: [
    {
      command: "node e2e-timeout/fake-backend.mjs",
      url: "http://127.0.0.1:8000/api/status",
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "node e2e/serve.mjs",
      url: "http://127.0.0.1:3000",
      reuseExistingServer: false,
      // The first run builds the frontend.
      timeout: 300_000,
    },
  ],
});
