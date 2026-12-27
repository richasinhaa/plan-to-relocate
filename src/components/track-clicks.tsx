"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/track";

/** One listener for the whole site: PDF downloads, partner links (/go/...) and other links out. */
export function TrackClicks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.origin === location.origin) {
        if (url.pathname.startsWith("/go/")) track("partner_click", { partner: url.pathname.split("/")[2], page: location.pathname });
        else if (url.pathname.startsWith("/downloads/")) track("file_download", { file_name: url.pathname.split("/")[2], page: location.pathname });
      } else if (url.protocol.startsWith("http")) {
        track("outbound_click", { link_domain: url.hostname, page: location.pathname });
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}

/** Wraps a calculator: the first time the visitor types or picks anything in it, "tool_use" is sent once. */
export function ToolUse({ tool, children }: { tool: string; children: React.ReactNode }) {
  const sent = useRef(false);
  const once = () => {
    if (sent.current) return;
    sent.current = true;
    track("tool_use", { tool });
  };
  return (
    <div onInputCapture={once} onClickCapture={(e) => { if ((e.target as Element).closest("button,[role=option],[role=radio]")) once(); }}>
      {children}
    </div>
  );
}
