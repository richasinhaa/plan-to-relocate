"use client";

import { useEffect, useRef, useState } from "react";

const PLAYER_JS = "https://cdn.ampproject.org/amp-story-player-v0.js";
const PLAYER_CSS = "https://cdn.ampproject.org/amp-story-player-v0.css";

let loading: Promise<void> | null = null;
function loadPlayer(): Promise<void> {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = PLAYER_CSS;
    document.head.appendChild(css);
    const s = document.createElement("script");
    s.src = PLAYER_JS;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("player"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Opens Web Stories (links marked data-story) in a full-screen viewer over the page, with a close button that
 * ends the story in one tap and leaves the reader where they were. Without JavaScript, or if the viewer can't
 * load, the link simply opens the story page.
 */
export function StoryViewer() {
  const [url, setUrl] = useState<string | null>(null);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[data-story]") as HTMLAnchorElement | null;
      if (!a) return;
      e.preventDefault();
      loadPlayer().then(
        () => setUrl(a.href),
        () => (window.location.href = a.href),
      );
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!url || !host.current) return;
    const el = host.current;
    const player = document.createElement("amp-story-player");
    player.setAttribute("style", "width:100%;height:100%");
    const config = document.createElement("script");
    config.type = "application/json";
    config.textContent = JSON.stringify({ behavior: { autoplay: false }, controls: [{ name: "close", position: "start" }, { name: "share" }] });
    const link = document.createElement("a");
    const u = new URL(url);
    u.searchParams.set("player", "1");
    link.href = u.toString();
    player.append(config, link);
    el.appendChild(player);
    const close = () => setUrl(null);
    player.addEventListener("amp-story-player-close", close);
    // The story player script upgrades elements added after it loads only when asked to.
    const w = window as unknown as { AmpStoryPlayer?: new (win: Window, el: Element) => { load(): void } };
    if (w.AmpStoryPlayer && !(player as unknown as { load?: unknown }).load) new w.AmpStoryPlayer(window, player).load();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      player.removeEventListener("amp-story-player-close", close);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      el.replaceChildren();
    };
  }, [url]);

  if (!url) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Story" className="fixed inset-0 z-[100] bg-navy-950/95">
      <div ref={host} className="mx-auto h-full w-full max-w-[min(100vw,calc(100dvh*0.5625))]" />
    </div>
  );
}
