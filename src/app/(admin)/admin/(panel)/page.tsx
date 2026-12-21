import Link from "next/link";
import { CheckCircle2, CircleAlert, CircleDashed } from "lucide-react";
import { AdminPage, Panel, StatusPill } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { adsenseReadiness } from "@/lib/readiness";
import { formatDate } from "@/lib/format";

export default async function Dashboard() {
  const now = new Date();
  const [checks, inReview, overdue, zero, counts] = await Promise.all([
    adsenseReadiness(),
    prisma.article.findMany({ where: { status: { in: ["IN_REVIEW", "FACT_CHECKED", "NEEDS_REVIEW"] } }, orderBy: { updatedAt: "desc" }, take: 20 }),
    prisma.article.findMany({ where: { status: "PUBLISHED", reviewBy: { lt: now } }, orderBy: { reviewBy: "asc" }, take: 20 }),
    prisma.searchLog.groupBy({ by: ["query"], where: { results: 0 }, _count: { query: true }, orderBy: { _count: { query: "desc" } }, take: 10 }),
    Promise.all([
      prisma.article.count({ where: { status: "PUBLISHED" } }),
      prisma.article.count({ where: { status: { not: "PUBLISHED" } } }),
      prisma.city.count({ where: { status: "PUBLISHED" } }),
      prisma.costItem.count({ where: { status: "VERIFIED" } }),
      prisma.costItem.count({ where: { status: "DRAFT" } }),
      prisma.lead.count({ where: { kind: "MOVE_HELP", status: "NEW" } }),
      prisma.lead.count({ where: { updatesConsent: true, status: { not: "SPAM" } } }),
    ]),
  ]);
  const [pub, drafts, cities, verified, unverified, newLeads, subscribers] = counts;
  const passed = checks.filter((c) => c.status === "pass").length;
  return (
    <AdminPage title="Dashboard">
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Link href="/admin/leads/" className="rounded-xl border border-orange-200 bg-orange-50 p-4 hover:bg-orange-100">
          <div className="text-xs text-orange-800">New help requests</div>
          <div className="tabular mt-1 text-2xl font-bold text-orange-900">{newLeads}</div>
        </Link>
        <Link href="/admin/leads/?tab=updates" className="rounded-xl border border-slate-200 bg-white p-4 hover:bg-slate-50">
          <div className="text-xs text-slate-500">Email list</div>
          <div className="tabular mt-1 text-2xl font-bold">{subscribers}</div>
        </Link>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["Published articles", pub],
          ["Drafts & in review", drafts],
          ["Published cities", cities],
          ["Verified figures", verified],
          ["Figures to verify", unverified],
        ].map(([k, v]) => (
          <div key={k as string} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{k}</div>
            <div className="tabular mt-1 text-2xl font-bold">{v}</div>
          </div>
        ))}
      </div>

      <Panel title={`AdSense readiness: ${passed} of ${checks.length} checks passed`} className="mb-6">
        <ul className="divide-y divide-slate-100">
          {checks.map((c) => (
            <li key={c.label} className="flex gap-3 py-3">
              {c.status === "pass" ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : c.status === "fail" ? (
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              ) : (
                <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              )}
              <div className="min-w-0">
                <div className="font-medium">{c.label}</div>
                <div className="text-sm text-slate-600">{c.detail}</div>
                {c.items && c.items.length > 0 && (
                  <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
                    {c.items.slice(0, 15).map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                    {c.items.length > 15 && <li>…and {c.items.length - 15} more</li>}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Review queue">
          {inReview.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing waiting for review.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {inReview.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3">
                  <Link href={`/admin/articles/${a.id}/`} className="hover:underline">{a.title}</Link>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Overdue reviews">
          {overdue.length === 0 ? (
            <p className="text-sm text-slate-500">No published pages are past their review date.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {overdue.map((a) => (
                <li key={a.id} className="flex justify-between gap-3">
                  <Link href={`/admin/articles/${a.id}/`} className="hover:underline">{a.title}</Link>
                  <span className="text-red-700">due {formatDate(a.reviewBy)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Searches with no results">
          {zero.length === 0 ? (
            <p className="text-sm text-slate-500">None yet. These are useful ideas for new content.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {zero.map((z) => (
                <li key={z.query} className="flex justify-between"><span>{z.query}</span><span className="text-slate-500">{z._count.query}×</span></li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </AdminPage>
  );
}
