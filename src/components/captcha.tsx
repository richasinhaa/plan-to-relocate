"use client";

import { useEffect, useRef } from "react";

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | null = null;

function load(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("captcha script failed"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Cloudflare Turnstile inside a form. Most visitors never see it: it only shows a checkbox when Cloudflare is
 * unsure. It adds a hidden "cf-turnstile-response" field the server checks. Pass the form's last result as
 * `reset` so a used token is replaced after an error.
 *
 * It starts only once someone touches the form (Turnstile downloads megabytes and keeps the phone busy, so it
 * must not load with every page). A submit that comes before the check has finished waits for it, up to a limit.
 */
export function Captcha({ reset, className }: { reset?: unknown; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);

  useEffect(() => {
    const el = box.current;
    const form = el?.closest("form");
    if (!SITE_KEY || !el) return;
    let gone = false;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      load()
        .then(() => {
          if (gone || !window.turnstile || id.current) return;
          id.current = window.turnstile.render(el, {
            sitekey: SITE_KEY,
            appearance: "interaction-only",
            size: "flexible",
            theme: "light",
            action: "form",
          });
        })
        .catch(() => {});
    };
    if (!form) {
      start();
      return () => {
        gone = true;
        if (id.current) window.turnstile?.remove(id.current);
        id.current = null;
      };
    }
    const token = () => (form.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement | null)?.value;
    let waiting = false;
    // Hold a submit until the token exists (at most ~10 s; after that the server's message explains).
    const onSubmit = (e: Event) => {
      if (token() || waiting) return;
      e.preventDefault();
      e.stopPropagation();
      start();
      waiting = true;
      const submitter = (e as SubmitEvent).submitter;
      const t0 = Date.now();
      const tick = () => {
        if (gone) return;
        if (token() || Date.now() - t0 > 10000) {
          form.requestSubmit(submitter instanceof HTMLElement && submitter.closest("form") === form ? (submitter as HTMLButtonElement) : undefined);
          waiting = false;
        } else setTimeout(tick, 150);
      };
      tick();
    };
    const events = ["focusin", "pointerdown", "keydown"] as const;
    events.forEach((ev) => form.addEventListener(ev, start, { passive: true }));
    form.addEventListener("submit", onSubmit, true);
    return () => {
      gone = true;
      events.forEach((ev) => form.removeEventListener(ev, start));
      form.removeEventListener("submit", onSubmit, true);
      if (id.current) window.turnstile?.remove(id.current);
      id.current = null;
    };
  }, []);

  useEffect(() => {
    if (reset && id.current) window.turnstile?.reset(id.current);
  }, [reset]);

  if (!SITE_KEY) return null;
  return <div ref={box} className={className} />;
}
