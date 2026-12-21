import { headers } from "next/headers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AdsScript } from "@/components/ads";
import { Analytics } from "@/components/analytics";
import { JsonLd } from "@/components/json-ld";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const path = h.get("x-pathname") ?? "/";
  const settings = await getSettings();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] overflow-hidden">
        <div className="bg-grid-light absolute inset-0" />
        <div className="absolute -top-40 right-[-10%] h-[28rem] w-[28rem] rounded-full bg-orange-400/15 blur-[110px]" />
        <div className="absolute -top-20 left-[-10%] h-[26rem] w-[26rem] rounded-full bg-sky-300/25 blur-[110px]" />
      </div>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <AdsScript path={path} />
      <Analytics />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          url: absoluteUrl("/"),
          logo: absoluteUrl("/android-chrome-512x512.png"),
          email: settings.contactEmail,
        }}
      />
    </>
  );
}
