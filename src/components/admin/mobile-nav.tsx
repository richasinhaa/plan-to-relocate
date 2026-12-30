"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, Menu, X } from "lucide-react";
import clsx from "clsx";
import { Bubble, ChatInboxIcon, SubscriberBell, useUnreadChats, useUnreadMessages } from "./chat-inbox";

export type NavItem = { href: string; label: string; badge?: "chats" | "messages" };

function active(pathname: string, href: string) {
  return href === "/admin/" ? pathname === "/admin/" || pathname === "/admin" : pathname.startsWith(href);
}

/** Sidebar on large screens; a top bar with a full-screen menu on phones. */
export function AdminNav({ items, footer, unreadChats, unreadMessages, newSubscribers }: { items: NavItem[]; footer: React.ReactNode; unreadChats: number | null; unreadMessages: number | null; newSubscribers: number | null }) {
  const pathname = usePathname();
  const chats = useUnreadChats(unreadChats ?? 0);
  const messages = useUnreadMessages(unreadMessages ?? 0);
  // The menu remembers the page it was opened on, so it closes by itself after navigating.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  const current = items.find((n) => active(pathname, n.href));
  // Deeper than a section's own page (e.g. one article): offer the way back to that section's list.
  const here = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const up = current && current.href !== "/admin/" && here !== current.href ? current.href : null;
  const links = (
    <>
      {items.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={clsx(
            "flex items-center justify-between rounded-lg px-3 py-3 text-base font-medium lg:py-2 lg:text-sm",
            active(pathname, n.href) ? "bg-navy-900 text-white" : "text-navy-900 hover:bg-slate-100",
          )}
        >
          {n.label}
          {n.badge === "chats" && unreadChats !== null && <Bubble n={chats} />}
          {n.badge === "messages" && unreadMessages !== null && <Bubble n={messages} />}
        </Link>
      ))}
      <Link href="/" target="_blank" className="rounded-lg px-3 py-3 text-base text-slate-500 hover:bg-slate-100 lg:py-2 lg:text-sm">
        View site ↗
      </Link>
    </>
  );
  return (
    <>
      {/* Phone / tablet top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur lg:hidden">
        {up ? (
          // Inside an item (an article, a city…): the title becomes a link back to its list.
          <Link href={up} className="-ml-2 inline-flex min-h-11 items-center gap-0.5 rounded-xl pr-3 text-base font-semibold text-navy-900 active:bg-slate-100">
            <ChevronLeft className="h-6 w-6" aria-hidden /> {current?.label}
          </Link>
        ) : (
          <div className="text-base font-semibold text-navy-900">{current?.label ?? "Admin"}</div>
        )}
        <div className="flex items-center gap-2">
        {newSubscribers !== null && <SubscriberBell initial={newSubscribers} />}
        {unreadChats !== null && <ChatInboxIcon initial={unreadChats} />}
        <button
          type="button"
          onClick={() => setOpenOn(open ? null : pathname)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-navy-900"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          {/* New messages live in the menu, so the menu button shows their count while it is closed. */}
          {!open && unreadMessages !== null && <Bubble n={messages} className="absolute -right-2 -top-2" />}
        </button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[61px] z-40 overflow-y-auto bg-white px-3 pb-10 pt-2 lg:hidden">
          <nav className="flex flex-col gap-1">{links}</nav>
          <div className="mt-4 border-t border-slate-200 px-3 pt-4 text-sm text-slate-600">{footer}</div>
        </div>
      )}
      {/* Desktop sidebar links */}
      <nav className="hidden flex-col gap-1 px-3 pb-3 lg:flex">{links}</nav>
      <div className="hidden border-t border-slate-200 p-4 text-xs text-slate-500 lg:block">{footer}</div>
    </>
  );
}
