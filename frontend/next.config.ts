import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The browser calls /api/..., and Next.js passes it on to the backend.
  rewrites() {
    return [
      { source: "/api/:path*", destination: "http://localhost:4000/:path*" },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
