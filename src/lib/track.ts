"use client";

import { useEffect, useRef } from "react";

/**
 * Analytics events, pushed to the Google Tag Manager dataLayer. GTM decides what to do with them (send to GA4 as
 * events or conversions); consent mode still applies there. Nothing personal goes in: no names, emails or answers.
 *
 * Events: generate_lead (lead_type), quiz_complete, visa_check, tool_use (tool), file_download, partner_click,
 * outbound_click.
 */
export function track(event: string, params: Record<string, string | number | undefined> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...params });
}

/** Fires once each time `when` turns true, such as a form's success state. */
export function useTrackWhen(when: unknown, event: string, params: Record<string, string | number | undefined> = {}) {
  const fired = useRef<unknown>(null);
  const p = JSON.stringify(params);
  useEffect(() => {
    if (!when || fired.current === when) return;
    fired.current = when;
    track(event, JSON.parse(p) as Record<string, string>);
  }, [when, event, p]);
}
