import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Lets a production build run beside the dev server without sharing .next (NEXT_DIST_DIR=.next-build)
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The UAT centre page was removed; old links land on the UAT scenarios in Scope & trust
  async redirects() {
    return [{ source: "/uat", destination: "/scope#uat-map", permanent: false }];
  }
};

export default nextConfig;
