import { afterEach, describe, expect, it, vi } from "vitest";

async function loadConfig() {
  vi.resetModules();
  return (await import("./next.config")).default;
}

describe("next.config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rewrites /api/* to BACKEND_URL when it is set", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend:8000");
    const config = await loadConfig();
    expect(await config.rewrites!()).toEqual([
      { source: "/api/:path*", destination: "http://backend:8000/api/:path*" },
    ]);
  });

  it("falls back to http://localhost:8000 when BACKEND_URL is unset", async () => {
    vi.stubEnv("BACKEND_URL", undefined);
    const config = await loadConfig();
    expect(await config.rewrites!()).toEqual([
      { source: "/api/:path*", destination: "http://localhost:8000/api/:path*" },
    ]);
  });

  it("lets the /api proxy wait 75 s, between the 60 s backend and the 90 s fetch limit", async () => {
    vi.stubEnv("BACKEND_URL", undefined);
    const config = await loadConfig();
    expect(config.experimental?.proxyTimeout).toBe(75000);
    expect(await config.rewrites!()).toEqual([
      { source: "/api/:path*", destination: "http://localhost:8000/api/:path*" },
    ]);
  });

  it("allows 127.0.0.1 as a dev origin", async () => {
    const config = await loadConfig();
    expect(config.allowedDevOrigins).toContain("127.0.0.1");
  });
});
