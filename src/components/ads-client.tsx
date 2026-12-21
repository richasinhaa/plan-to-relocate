"use client";

import { useEffect, useRef } from "react";

export function AdSenseLoader({ src }: { src: string }) {
  useEffect(() => {
    const add = () => {
      if (document.querySelector('script[src*="adsbygoogle.js"]')) return;
      const s = document.createElement("script");
      s.async = true;
      s.src = src;
      s.crossOrigin = "anonymous";
      document.head.appendChild(s);
    };
    // Load after hydration and when the browser is idle, to protect Core Web Vitals.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(add, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(add, 200);
    return () => window.clearTimeout(id);
  }, [src]);
  return null;
}

export function AdUnit({ client, slot }: { client: string; slot: string }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      if (ref.current && !ref.current.dataset.adsbygoogleStatus) (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* ad blockers or not-yet-approved accounts */
    }
  }, []);
  return (
    // min-height reserves space so the ad doesn't shift the layout (CLS).
    <ins
      ref={ref}
      className="adsbygoogle block min-h-[280px] rounded-xl bg-slate-50"
      style={{ display: "block" }}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}
