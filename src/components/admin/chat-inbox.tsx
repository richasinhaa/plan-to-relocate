"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { Bell, Inbox } from "lucide-react";
import clsx from "clsx";

/*
 * One shared unread count for every inbox bubble on the page (header icon and the "Chats" menu item). It is polled
 * every 30 seconds while the tab is visible, and again whenever the tab regains focus or the admin changes page.
 */
const POLL_MS = 30_000;
type Counts = { chats: number; messages: number; subscribers: number };
let count: Counts | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function set(n: Counts) {
  if (count && n.chats === count.chats && n.messages === count.messages && n.subscribers === count.subscribers) return;
  count = n;
  listeners.forEach((l) => l());
}

export async function refreshChatInbox() {
  if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
  try {
    const res = await fetch("/api/admin/chats/unread/", { cache: "no-store" });
    if (res.ok) {
      const j = (await res.json()) as { count: number; messages?: number; subscribers?: number };
      set({ chats: j.count, messages: j.messages ?? 0, subscribers: j.subscribers ?? 0 });
    }
  } catch {
    // offline: keep the last count
  }
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!timer) {
    timer = setInterval(refreshChatInbox, POLL_MS);
    window.addEventListener("focus", refreshChatInbox);
    document.addEventListener("visibilitychange", refreshChatInbox);
  }
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
      window.removeEventListener("focus", refreshChatInbox);
      document.removeEventListener("visibilitychange", refreshChatInbox);
    }
  };
}

function useCounts(): Counts | null {
  const live = useSyncExternalStore(subscribe, () => count, () => null);
  const pathname = usePathname();
  useEffect(() => {
    refreshChatInbox(); // opening a chat or marking a message read changes the counts, so re-check after every page change
  }, [pathname]);
  return live;
}

/** The live unread chat count, starting from the server-rendered one. */
export function useUnreadChats(initial: number): number {
  return useCounts()?.chats ?? initial;
}

/** The live count of unread contact-form and Romi enquiries (Admin → Messages). */
export function useUnreadMessages(initial: number): number {
  return useCounts()?.messages ?? initial;
}

export function Bubble({ n, className }: { n: number; className?: string }) {
  if (n <= 0) return null;
  return (
    <span
      className={clsx(
        "inline-flex min-w-5 items-center justify-center rounded-full bg-orange-600 px-1.5 text-[11px] font-bold leading-5 text-white ring-2 ring-white",
        className,
      )}
    >
      {n > 99 ? "99+" : n}
    </span>
  );
}

/** Inbox icon with a bubble showing how many Romi conversations are unread. */
export function ChatInboxIcon({ initial }: { initial: number }) {
  const n = useUnreadChats(initial);
  return (
    <Link
      href="/admin/chats/"
      aria-label={n ? `Chats: ${n} unread` : "Chats: no unread conversations"}
      title={n ? `${n} unread chat${n === 1 ? "" : "s"}` : "Chats"}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy-900 transition hover:bg-slate-100 lg:h-9 lg:w-9"
    >
      <Inbox className="h-5 w-5" />
      {n > 0 && (
        <>
          <span aria-hidden className="absolute -right-1.5 -top-1.5 h-5 w-5 animate-ping rounded-full bg-orange-500 opacity-40" />
          <Bubble n={n} className="absolute -right-2 -top-2" />
        </>
      )}
    </Link>
  );
}

/** Bell icon (admins only) with a bubble showing how many people subscribed since the admin last opened Push notifications. */
export function SubscriberBell({ initial }: { initial: number }) {
  const n = useCounts()?.subscribers ?? initial;
  const label = n ? `${n} new push subscriber${n === 1 ? "" : "s"}` : "No new push subscribers";
  return (
    <Link
      href="/admin/push/"
      aria-label={label}
      title={label}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy-900 transition hover:bg-slate-100 lg:h-9 lg:w-9"
    >
      <Bell className="h-5 w-5" aria-hidden />
      <Bubble n={n} className="absolute -right-2 -top-2" />
    </Link>
  );
}

/** On Admin → Push: marks the subscribers as seen, which clears the bell. */
export function MarkSubscribersSeen() {
  useEffect(() => {
    void fetch("/api/admin/subscribers/seen/", { method: "POST" })
      .then(refreshChatInbox)
      .catch(() => {});
  }, []);
  return null;
}

/** Re-reads the unread counts when it mounts. Render with key={count} on a page whose actions change the count. */
export function RefreshInbox() {
  useEffect(() => {
    refreshChatInbox();
  }, []);
  return null;
}
