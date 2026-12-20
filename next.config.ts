import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // small self contained server for the VPS (node .next/standalone/server.js)
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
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
