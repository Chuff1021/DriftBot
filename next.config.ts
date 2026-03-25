import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exclude native modules from bundling
  serverExternalPackages: ['better-sqlite3', '@drift-labs/sdk', '@solana/web3.js'],

  // Empty turbopack config to allow Turbopack to work
  turbopack: {},
};

export default nextConfig;
