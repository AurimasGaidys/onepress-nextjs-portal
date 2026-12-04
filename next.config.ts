import type { NextConfig } from "next";

const config: NextConfig = {
  // WordPress permalinks end with a slash; keep URLs identical for SEO.
  trailingSlash: true,
  poweredByHeader: false,
  // Standalone output = small Docker image for the VPS.
  output: "standalone",
};

export default config;
