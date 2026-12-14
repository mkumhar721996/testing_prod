import type { NextConfig } from "next";

const apiBaseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:3000";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Browser calls stay same-origin; the Web API is reached only through this proxy (ADR-0001).
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiBaseUrl}/api/:path*` }];
  },
};

export default nextConfig;
