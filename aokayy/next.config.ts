import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },

  // ============================================
  // MongoDB / Mongoose Critical Config
  // Reference: https://mongoosejs.com/docs/nextjs.html
  // ============================================

  // 1. esmExternals: "loose" — Fixes bson parser ESM issues in MongoDB driver
  //    Required for BOTH Turbopack and Webpack builds
  experimental: {
    esmExternals: "loose",
  },

  // 2. turbopack: {} — Required by Next.js 16 when webpack config is also present
  //    Without this, `next build` (Turbopack default) will error:
  //    "This build is using Turbopack, with a webpack config and no turbopack config"
  turbopack: {},

  // 3. serverExternalPackages — Tells Next.js to NOT bundle these native modules
  //    This is THE critical setting for MongoDB/Mongoose to work on Vercel
  //    Works with BOTH Turbopack and Webpack
  serverExternalPackages: ["mongoose"],

  // 4. webpack config — Only used when `--webpack` flag is passed
  //    Needed for Termux/Android compatibility and extra mongoose fixes
  webpack: (config, { dev, isServer }) => {
    // Required by MongoDB's bson parser (webpack only)
    config.experiments = {
      ...config.experiments,
      topLevelAwait: true,
    };

    // Client-side fallbacks for Node.js native modules
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }

    // Termux Fix: Disable filesystem caching (causes EACCES errors)
    if (dev) {
      config.cache = false;
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules", "**/.git", "**/data/data", "**/data"],
        poll: 1000,
      };
    }

    return config;
  },

  // Security headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://yixe.dongtube.my.id https://cashify.my.id",
              "font-src 'self' data:",
              "connect-src 'self' https://cashify.my.id https://api.fonnte.com https://api.telegram.org",
              "media-src 'self' https: blob:",
              "frame-ancestors 'none'",
            ].join("; "),
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
