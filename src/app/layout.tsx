import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter, Source_Serif_4 } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, isIndexable, siteUrl } from "@/lib/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-source-serif", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  // Google Search Console: set GOOGLE_SITE_VERIFICATION in Railway to the "content" value of the HTML tag method.
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
  // Pinterest: claims plantorelocate.com for the Pinterest business account (Settings → Claimed accounts).
  other: { "p:domain_verify": "d7386424cf1006288f532691da627a72" },
  title: { default: `${SITE_NAME}: ${SITE_TAGLINE}`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  // max-image-preview:large lets Google show our photos big in Discover and search (otherwise only a thumbnail).
  robots: isIndexable()
    ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 }
    : { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = { themeColor: "#021E39", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={`${inter.variable} ${display.variable} ${serif.variable}`}>
      <head>
        {/* The guides feed, on every page: Chrome's "Follow" button and Google Discover use it to pick up new guides.
            (Set here, not in metadata, because each page's own alternates would replace it.) */}
        <link rel="alternate" type="application/rss+xml" title={`${SITE_NAME}: new guides`} href="/feed.xml" />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
