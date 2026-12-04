import type { NextConfig } from "next";

const config: NextConfig = {
  // WordPress permalinks end with a slash; keep URLs identical for SEO.
  trailingSlash: true,
  poweredByHeader: false,
  // Standalone output = small Docker image for the VPS.
  output: "standalone",
  experimental: {
    // The stylesheet is small; shipping it inside the HTML removes a
    // render-blocking request (the HTML itself is cached by the CDN).
    inlineCss: true,
  },
};

export default config;
