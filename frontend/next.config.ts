import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // The README opens the app at http://127.0.0.1:3000. Without this, `next dev` blocks its
  // dev resources for that host and the page never hydrates (no status fetch, no banner).
  allowedDevOrigins: ["127.0.0.1"],
  // Time budget (AD-14): backend deadline 60 s < this proxy limit 75 s < fetch abort 90 s.
  experimental: { proxyTimeout: 75000 },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;
