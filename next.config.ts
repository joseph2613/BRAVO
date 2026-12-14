import type { NextConfig } from "next";

// BRAVO_EXPORT=1 produit une version 100 % statique (démo) dans /out.
const isExport = process.env.BRAVO_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isExport ? { output: "export" as const, trailingSlash: true, images: { unoptimized: true } } : {}),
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
