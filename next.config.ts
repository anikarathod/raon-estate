import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },

  cacheComponents: false,
  partialPrefetching: false,

  // Image optimisation
  images: {
    unoptimized: false,

    formats: ["image/webp"],

    qualities: [60, 75, 85],

    // Cache optimised images for at least 24 hours
    minimumCacheTTL: 86400,

    remotePatterns: [
      ...(supabaseUrl
        ? [
            {
              protocol: "https" as const,
              hostname: new URL(supabaseUrl).hostname,
              pathname: "/storage/v1/object/public/**",
              search: "",
            },
          ]
        : []),

      {
        protocol: "https" as const,
        hostname: "images.unsplash.com",
        pathname: "/photo-**",
      },
    ],
  },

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