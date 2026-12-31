import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components disallows explicit `runtime` segment config on route
  // handlers; BetterAuth's MongoDB adapter needs `runtime = "nodejs"` on Vercel.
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
