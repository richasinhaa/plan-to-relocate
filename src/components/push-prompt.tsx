"use client";

import { useEffect, useState } from "react";
import { BellRing, X } from "lucide-react";
import { track } from "@/lib/track";

type Config = { key?: string; prompt: boolean; delay: number; title: string; text: string; allow: string; later: string; laterDays: number };

const LATER = "ptr-push-later";
const SYNCED = "ptr-push-synced";

const keyBytes = (b64: string) => {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

export async function subscribeBrowser(key: string, extra: Record<string, unknown> = {}) {
  const reg = await navigator.serviceWorker.register("/push-sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }));
  const r = await fetch("/api/push/subscribe/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON(), path: location.pathname, ...extra }) });
  if (!r.ok) throw new Error("subscribe failed");
  localStorage.setItem(SYNCED, String(Date.now()));
}

const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/**
 * Asks visitors whether they'd like notifications: our own small card first, and the browser's permission
 * box only after they choose "Allow" (so a "no" here never blocks us for good). "Not now" hides it for a few days.
 * People who already allowed are kept in sync quietly, once a day.
 */
export function PushPrompt() {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supported() || Notification.permission === "denied") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      const c = (await fetch("/api/push/config/").then((r) => r.json()).catch(() => null)) as Config | null;
      if (!c?.key) return;
      if (Notification.permission === "granted") {
        if (Date.now() - Number(localStorage.getItem(SYNCED) ?? 0) > 86_400_000) await subscribeBrowser(c.key).catch(() => {});
        return;
      }
      if (!c.prompt || Number(localStorage.getItem(LATER) ?? 0) > Date.now()) return;
      setCfg(c);
      timer = setTimeout(() => {
        setOpen(true);
        track("push_prompt_shown");
      }, Math.max(0, c.delay) * 1000);
    })();
    return () => clearTimeout(timer);
  }, []);

  if (!open || !cfg) return null;

  const later = () => {
    localStorage.setItem(LATER, String(Date.now() + cfg.laterDays * 86_400_000));
    setOpen(false);
    track("push_prompt_later");
  };
  const allow = async () => {
    setBusy(true);
    try {
      const p = await Notification.requestPermission();
      if (p === "granted") {
        await subscribeBrowser(cfg.key!);
        track("push_subscribed");
      } else {
        localStorage.setItem(LATER, String(Date.now() + 30 * 86_400_000));
        track("push_denied");
      }
    } catch {
      /* nothing to do: the visitor can try again another day */
    }
    setOpen(false);
  };

  return (
    <div role="dialog" aria-labelledby="push-title" className="fixed inset-x-3 top-3 z-[60] mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:top-5">
      <button onClick={later} aria-label="Close" className="absolute right-2 top-2 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
        <X className="h-4 w-4" aria-hidden />
      </button>
      <div className="flex gap-3 pr-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600">
          <BellRing className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p id="push-title" className="font-semibold text-navy-900">{cfg.title}</p>
          <p className="mt-1 text-sm text-slate-600">{cfg.text}</p>
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button onClick={later} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">{cfg.later}</button>
        <button onClick={allow} disabled={busy} className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700 disabled:opacity-60">{busy ? "…" : cfg.allow}</button>
      </div>
    </div>
  );
}
