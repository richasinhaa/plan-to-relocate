import { Logo } from "@/components/logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { can, currentUser, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/mobile-nav";
import { ChatInboxIcon, SubscriberBell } from "@/components/admin/chat-inbox";
import { newSubscriberCount } from "@/lib/push-admin";
import { NavProgress } from "@/components/nav-progress";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin/", label: "Dashboard" },
  { href: "/admin/articles/", label: "Articles" },
  { href: "/admin/comments/", label: "Comments" },
  { href: "/admin/partners/", label: "Partners & services" },
  { href: "/admin/leads/", label: "Leads" },
  { href: "/admin/chats/", label: "Chats", badge: "chats" as const },
  { href: "/admin/messages/", label: "Messages", badge: "messages" as const },
  { href: "/admin/journeys/", label: "Journeys" },
  { href: "/admin/roadmap/", label: "Content roadmap" },
  { href: "/admin/media/", label: "Media" },
  { href: "/admin/pinterest/", label: "Pinterest" },
  { href: "/admin/push/", label: "Push notifications" },
  { href: "/admin/countries/", label: "Countries" },
  { href: "/admin/cities/", label: "Cities" },
  { href: "/admin/data/", label: "Cost data" },
  { href: "/admin/comparisons/", label: "Comparisons" },
  { href: "/admin/authors/", label: "Authors" },
  { href: "/admin/sections/", label: "Sections" },
  { href: "/admin/rates/", label: "Exchange rates" },
  { href: "/admin/redirects/", label: "Redirects" },
  { href: "/admin/users/", label: "Users" },
  { href: "/admin/settings/", label: "Settings & ads" },
  { href: "/admin/audit/", label: "Audit log" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/admin/login/");
  // Chats hold what visitors typed, so only editors and admins see them (as with contact messages).
  const seesChats = can.publish(user.role);
  const [unreadChats, unreadMessages] = seesChats
    ? await Promise.all([prisma.chatConversation.count({ where: { read: false } }), prisma.contactMessage.count({ where: { read: false } })])
    : [0, 0];
  const newSubscribers = can.seeSubscriberBell(user.role) ? await newSubscriberCount(user.id) : null;
  const nav = seesChats ? NAV : NAV.filter((n) => n.href !== "/admin/chats/" && n.href !== "/admin/messages/");
  const footer = (
    <>
      <div className="font-medium text-navy-900">{user.email}</div>
      <div>{user.role.replace("_", " ").toLowerCase()}</div>
      <div className="mt-3 flex gap-4">
        <Link href="/admin/account/" className="underline">Account</Link>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/admin/login/" });
          }}
        >
          <button className="underline">Sign out</button>
        </form>
      </div>
    </>
  );
  return (
    <div className="admin-shell min-h-screen bg-slate-50 lg:grid lg:grid-cols-[230px_1fr]">
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <aside className="bg-white lg:min-h-screen lg:border-r lg:border-slate-200">
        <div className="hidden p-4 lg:block">
          <Link href="/admin/">
            <Logo size="sm" />
          </Link>
          <div className="mt-1 flex items-center justify-between">
            <Link href="/admin/" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Admin</Link>
            <div className="flex items-center gap-3">
              {newSubscribers !== null && <SubscriberBell initial={newSubscribers} />}
              {seesChats && <ChatInboxIcon initial={unreadChats} />}
            </div>
          </div>
        </div>
        <AdminNav items={nav} footer={footer} unreadChats={seesChats ? unreadChats : null} unreadMessages={seesChats ? unreadMessages : null} newSubscribers={newSubscribers} />
      </aside>
      <main className="min-w-0 px-3 py-4 pb-28 sm:p-8">{children}</main>
    </div>
  );
}
