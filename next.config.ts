import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pakasir.com',
      },
      {
        protocol: 'https',
        hostname: '**.pakasir.com',
      },
    ],
  },
};

export default nextConfig;
