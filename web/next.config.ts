import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // /api/* обслуживает app/api/[...path]/route.ts - обычный route handler,
  // а не rewrites(), потому что rewrites "запекает" API_INTERNAL_URL на этапе
  // сборки и не видит переменную окружения, заданную во время запуска контейнера.
};

export default nextConfig;
