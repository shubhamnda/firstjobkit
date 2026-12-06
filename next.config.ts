import type { NextConfig } from "next";

// Static export: the whole site is plain files, hosted free (GitHub Pages, Cloudflare Pages, Netlify).
// Set BASE_PATH=/repo-name when the site lives under a sub-path (GitHub Pages project sites).
const basePath = process.env.BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  // the site build checks only the website; the crawler is checked on its own (tsc --noEmit, test:pipeline)
  typescript: { tsconfigPath: "tsconfig.build.json" },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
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
