import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

// One canonical host for search engines: the bare domain and the *.up.railway.app address 301 to SITE_URL.
const canonical = (() => {
  try {
    return process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
  } catch {
    return null;
  }
})();
const bare = (h: string) => h.replace(/^www\./, "");

export default auth((req) => {
  const { pathname } = req.nextUrl;

  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (canonical && host && host !== canonical.hostname && (bare(host) === bare(canonical.hostname) || host.endsWith(".up.railway.app"))) {
    return NextResponse.redirect(new URL(pathname + req.nextUrl.search, canonical.origin), 301);
  }

  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login") && !req.auth) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Pass the path to server components (used for ad-free page rules).
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", pathname);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  if (pathname.startsWith("/admin")) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
});

export const config = {
  // Image routes (pins, infographics) are left out: no auth cookies on them, so Cloudflare can cache them.
  matcher: ["/((?!_next/static|_next/image|api/|media/|infographic/|pin/|brand/|favicon|apple-touch-icon|android-chrome|maskable-icon|site.webmanifest|robots.txt|sitemap.xml|ads.txt|push-sw.js|feed.xml|news-sitemap.xml|share/).*)"],
};
