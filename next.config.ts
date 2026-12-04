import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Authentication requires a server; do not restore static export or a basePath.
  trailingSlash: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  experimental: { serverActions: { bodySizeLimit: "16kb" } },
  // Keep the @/src alias explicit for the Webpack production build used in Docker.
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@": path.resolve(process.cwd(), "src"),
    };
    return config;
  },
};

export default nextConfig;
