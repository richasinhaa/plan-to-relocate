import { Suspense } from "react";
import { cookies, headers } from "next/headers";
import { CurrencyProvider } from "@/components/currency";
import { CURRENCY_COOKIE, validCurrency } from "@/lib/currency-pref";
import { latestRates } from "@/lib/data";
import { NavProgress } from "@/components/nav-progress";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AdsScript } from "@/components/ads";
import { Analytics } from "@/components/analytics";
import { TrackClicks } from "@/components/track-clicks";
import { JsonLd } from "@/components/json-ld";
import { RomiChat } from "@/components/chat/romi-chat";
import { PushPrompt } from "@/components/push-prompt";
import { NewsPopup } from "@/components/news-popup";
import { freshness, latestNews, newsCountry, newsPath } from "@/lib/news";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const path = h.get("x-pathname") ?? "/";
  const currency = validCurrency((await cookies()).get(CURRENCY_COOKIE)?.value);
  // Exchange rates for the "≈ in your currency" figures; the page still renders without them.
  const rates = await latestRates().catch(() => []);
  // The two newest news stories for the slide-up panel; the page still renders without them.
  // Fetched on every page, the homepage too: visitors who start there see it on the next page they open.
  const popupNews = (await latestNews(3).catch(() => [])).map((n) => ({ id: n.id, href: newsPath(n), title: n.title, country: newsCountry(n), when: freshness(n.publishedAt!), image: n.featuredImage }));
  return (
    <CurrencyProvider initial={currency} rates={rates}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] overflow-hidden">
        <div className="bg-grid-light absolute inset-0" />
        {/* Soft glows drawn with gradients: same look as a CSS blur, but cheap for phones to paint. */}
        <div className="absolute -top-56 right-[-18%] h-[44rem] w-[44rem] bg-[radial-gradient(closest-side,rgb(251_146_60/0.16),transparent)]" />
        <div className="absolute -top-36 left-[-18%] h-[42rem] w-[42rem] bg-[radial-gradient(closest-side,rgb(125_211_252/0.26),transparent)]" />
      </div>
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <AdsScript path={path} />
      <Analytics />
      <TrackClicks />
      <PushPrompt />
      {popupNews.length > 0 && <NewsPopup items={popupNews} />}
      {/* The chat assistant appears only when an OpenAI API key is configured. */}
      {process.env.OPENAI_API_KEY && <RomiChat />}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          url: absoluteUrl("/"),
          logo: absoluteUrl("/android-chrome-512x512.png"),
          contactPoint: { "@type": "ContactPoint", contactType: "customer support", url: absoluteUrl("/contact/") },
        }}
      />
    </CurrencyProvider>
  );
}
