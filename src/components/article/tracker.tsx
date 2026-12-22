"use client";

import { useEffect } from "react";

function send(a: string, e: "v" | "r" | "s") {
  const body = JSON.stringify({ a, e });
  try {
    if (navigator.sendBeacon?.("/api/track/", body)) return;
  } catch {}
  fetch("/api/track/", { method: "POST", body, keepalive: true }).catch(() => {});
}

/** Counts one view per guide per browser tab session, one read when the reader reaches the end, and share clicks. */
export function ArticleTracker({ articleId }: { articleId: string }) {
  useEffect(() => {
    const seen = (k: string) => {
      try {
        if (sessionStorage.getItem(k)) return true;
        sessionStorage.setItem(k, "1");
      } catch {}
      return false;
    };
    if (!seen(`ptr-v:${articleId}`)) send(articleId, "v");

    const end = document.getElementById("share");
    let io: IntersectionObserver | undefined;
    if (end && "IntersectionObserver" in window) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          io?.disconnect();
          if (!seen(`ptr-r:${articleId}`)) send(articleId, "r");
        }
      });
      io.observe(end);
    }
    const onClick = (ev: MouseEvent) => {
      if ((ev.target as Element | null)?.closest?.("[data-track='share']")) send(articleId, "s");
    };
    document.addEventListener("click", onClick);
    return () => {
      io?.disconnect();
      document.removeEventListener("click", onClick);
    };
  }, [articleId]);
  return null;
}
