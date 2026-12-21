import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  // Image uploads go through server actions (default limit is 1 MB).
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/brand/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
  async redirects() {
    return [
      // Canonical host: apex → www (only when the request uses the apex host).
      {
        source: "/:path*",
        has: [{ type: "host", value: "plantorelocate.com" }],
        destination: "https://www.plantorelocate.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
