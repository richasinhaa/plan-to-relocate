"use client";

import { useSyncExternalStore } from "react";
import { dateTime, when } from "@/lib/chat/when";

const noop = () => () => {};

/**
 * A time shown in the viewer's own time zone (the server only knows UTC, so this renders in the browser).
 * "relative": "3 min ago", "yesterday 14:05"; "datetime": "12 Dec 2026, 09:30". Hover shows the full time and zone.
 */
export function LocalTime({ date, style = "relative" }: { date: Date | string; style?: "relative" | "datetime" }) {
  const client = useSyncExternalStore(noop, () => true, () => false);
  const d = new Date(date);
  if (!client) return <time dateTime={d.toISOString()} className="inline-block min-w-[4ch]">&nbsp;</time>;
  const full = d.toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" });
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <time dateTime={d.toISOString()} title={`${full} (${zone})`}>
      {style === "relative" ? when(d) : dateTime(d)}
    </time>
  );
}
