import Script from "next/script";

/** Google Tag Manager container (set GTM_ID to override; GTM_ID="off" disables it). */
const GTM_ID = process.env.GTM_ID || "GTM-N9HQFN2J";

/**
 * Google Tag Manager, plus GA4 directly when GA_MEASUREMENT_ID is set (don't also add the
 * same GA4 tag inside GTM, or page views are counted twice). Public pages only.
 * Consent is handled by Google's certified CMP (AdSense Privacy & messaging).
 */
export function Analytics() {
  const gtm = /^GTM-[A-Z0-9]+$/.test(GTM_ID) ? GTM_ID : null;
  const ga = process.env.GA_MEASUREMENT_ID;
  const gaId = ga && /^G-[A-Z0-9]+$/.test(ga) ? ga : null;
  return (
    <>
      <Script id="gtag-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${gtm ? `dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});` : ""}${gaId ? `gtag('config','${gaId}');` : ""}`}
      </Script>
      {gtm && <Script src={`https://www.googletagmanager.com/gtm.js?id=${gtm}`} strategy="afterInteractive" />}
      {gaId && <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />}
      {gtm && (
        <noscript>
          <iframe src={`https://www.googletagmanager.com/ns.html?id=${gtm}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
        </noscript>
      )}
    </>
  );
}
