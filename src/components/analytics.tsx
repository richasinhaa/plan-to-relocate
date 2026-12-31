import Script from "next/script";

/** Google Tag Manager container (set GTM_ID to override; GTM_ID="off" disables it). */
const GTM_ID = process.env.GTM_ID || "GTM-N9HQFN2J";

/**
 * Google Tag Manager, plus GA4 directly when GA_MEASUREMENT_ID is set (don't also add the
 * same GA4 tag inside GTM, or page views are counted twice). Public pages only.
 * Consent: Google Consent Mode v2. In the UK, EEA and Switzerland, storage and ad personalisation start as "denied"
 * and nothing is stored until the visitor accepts in Google's certified consent message (AdSense → Privacy &
 * messaging), which updates these settings. Elsewhere they default to "granted".
 */

// EU member states, the rest of the EEA, the UK and Switzerland: where consent is required before cookies.
const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
];
const DENIED = "{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:" + JSON.stringify(CONSENT_REGIONS) + "}";
/** Ahrefs Web Analytics site key (public: it appears in every page). Set AHREFS_ANALYTICS_KEY="off" to turn it off. */
const AHREFS_KEY = process.env.AHREFS_ANALYTICS_KEY || "rksAFNeuxBvoYiaZR65YLA";
const GRANTED = "{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'}";
export function Analytics() {
  const gtm = /^GTM-[A-Z0-9]+$/.test(GTM_ID) ? GTM_ID : null;
  const ga = process.env.GA_MEASUREMENT_ID;
  const gaId = ga && /^G-[A-Z0-9]+$/.test(ga) ? ga : null;
  return (
    <>
      {/* Consent defaults must run before any Google tag: a plain inline script runs as the HTML is parsed, before the
          tags below (which load after the page becomes interactive). */}
      <script
        id="consent-default"
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',${DENIED});gtag('consent','default',${GRANTED});gtag('set','ads_data_redaction',true);gtag('set','url_passthrough',true);`,
        }}
      />
      <Script id="gtag-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${gtm ? `dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});` : ""}${gaId ? `gtag('config','${gaId}');` : ""}`}
      </Script>
      {gtm && <Script src={`https://www.googletagmanager.com/gtm.js?id=${gtm}`} strategy="afterInteractive" />}
      {gaId && <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />}
      {/* Ahrefs Web Analytics: cookieless, so it needs no consent. React places an async script with a src in <head>. */}
      {/^[A-Za-z0-9]+$/.test(AHREFS_KEY) && AHREFS_KEY !== "off" && <script src="https://analytics.ahrefs.com/analytics.js" data-key={AHREFS_KEY} async />}
      {gtm && (
        <noscript>
          <iframe src={`https://www.googletagmanager.com/ns.html?id=${gtm}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
        </noscript>
      )}
    </>
  );
}
