import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser, signOut } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin/", label: "Dashboard" },
  { href: "/admin/articles/", label: "Articles" },
  { href: "/admin/roadmap/", label: "Content roadmap" },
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
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="border-b border-slate-200 bg-white lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between p-4 lg:block">
          <Link href="/admin/">
            <Image src="/brand/plantorelocate-wordmark-compact.svg" alt="PlanToRelocate" width={150} height={21} className="h-5 w-auto" />
            <span className="mt-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">Admin</span>
          </Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-100">
              {n.label}
            </Link>
          ))}
          <Link href="/" target="_blank" className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">
            View site ↗
          </Link>
        </nav>
        <div className="hidden border-t border-slate-200 p-4 text-xs text-slate-500 lg:block">
          <div className="font-medium text-navy-900">{user.email}</div>
          <div>{user.role.replace("_", " ").toLowerCase()}</div>
          <div className="mt-2 flex gap-3">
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
        </div>
      </aside>
      <main className="p-4 sm:p-8">{children}</main>
    </div>
  );
}
