import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Force Turbopack to use this folder as the workspace root.
  // This prevents Next from inferring the parent project as the root
  // which can cause it to load the wrong `.env` and other files.
  turbopack: {
    root: './',
  },
};

export default nextConfig;
