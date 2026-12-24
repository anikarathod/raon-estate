import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },

  cacheComponents: false,
  partialPrefetching: false,

  compress: true,

  images: {
    unoptimized: false,

    formats: ["image/webp"],

    qualities: [60, 75, 85],

    minimumCacheTTL: 86400,

    // Responsive widths for logos and property cards.
    imageSizes: [
      32, 48, 64, 96, 128, 256,
      384, 400, 480, 512,
    ],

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
};

export default nextConfig;