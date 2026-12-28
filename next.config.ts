import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  // Uploaded images are resized by src/app/media/[key]/route.ts (see src/lib/image-loader.ts).
  images: { loader: "custom", loaderFile: "./src/lib/image-loader.ts" },
  // Image uploads go through server actions (default limit is 1 MB).
  // The middleware buffers request bodies too (default 10 MB): keep both limits in step, or larger uploads are cut off.
  experimental: { serverActions: { bodySizeLimit: "16mb" }, proxyClientMaxBodySize: "16mb" },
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
        // The notifications service worker must never be cached for long, or fixes would take days to reach browsers.
        source: "/push-sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }],
      },
      {
        source: "/brand/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
  async redirects() {
    return [
      // Canonical host for the files the middleware skips. Page paths are redirected in src/middleware.ts,
      // which keeps the trailing slash so it is a single hop.
      ...["/robots.txt", "/sitemap.xml", "/ads.txt"].map((file) => ({
        source: file,
        has: [{ type: "host" as const, value: "plantorelocate.com" }],
        destination: `https://www.plantorelocate.com${file}`,
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;
