import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end suite in demo mode. Starts its own backend (no API key, so demo mode, whatever is
 * in `.env`) and the production frontend, on one Chromium worker. A server already listening on
 * port 3000 or 8000 is never reused: it could be running with a real key.
 */
export default defineConfig({
  testDir: "./e2e",
  // Only the browser specs; `*.test.ts` files in e2e/ are Vitest unit tests.
  testMatch: "**/*.spec.ts",
  forbidOnly: true,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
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
      command: "uv run --frozen fastapi run --host 127.0.0.1 --port 8000",
      cwd: "../backend",
      // pydantic-settings lets the environment win over `.env`.
      env: { ANTHROPIC_API_KEY: "" },
      url: "http://127.0.0.1:8000/api/status",
      reuseExistingServer: false,
      timeout: 120_000,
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
