import Link from "next/link";
import { BarChart3, Eye, Heart, MessageCircle, Share2, BookOpenCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";

const DAY = 86_400_000;
const n = (v: number) => v.toLocaleString("en-US");

/** Shown only to signed-in team members on a live guide: views and engagement, from our own daily totals. */
export async function AdminArticleStats({ articleId }: { articleId: string }) {
  const today = new Date(new Date().toISOString().slice(0, 10));
  const since30 = new Date(today.getTime() - 29 * DAY);
  const [all, recent, first, likes, approved, pending] = await Promise.all([
    prisma.articleDailyStat.aggregate({ where: { articleId }, _sum: { views: true, reads: true, shares: true } }),
    prisma.articleDailyStat.findMany({ where: { articleId, day: { gte: since30 } }, orderBy: { day: "asc" } }),
    prisma.articleDailyStat.findFirst({ where: { articleId }, orderBy: { day: "asc" }, select: { day: true } }),
    prisma.articleLike.count({ where: { articleId } }),
    prisma.comment.count({ where: { articleId, status: "APPROVED" } }),
    prisma.comment.count({ where: { articleId, status: "PENDING" } }),
  ]);
  const views = all._sum.views ?? 0;
  const reads = all._sum.reads ?? 0;
  const shares = all._sum.shares ?? 0;
  const byDay = new Map(recent.map((r) => [r.day.toISOString().slice(0, 10), r.views]));
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(since30.getTime() + i * DAY).toISOString().slice(0, 10);
    return { d, v: byDay.get(d) ?? 0 };
  });
  const max = Math.max(1, ...days.map((x) => x.v));
  const last7 = days.slice(-7).reduce((s, x) => s + x.v, 0);
  const last30 = days.reduce((s, x) => s + x.v, 0);
  const pct = (part: number) => (views ? `${Math.round((part / views) * 100)}%` : "–");

  const tiles = [
    { icon: Eye, label: "Views", value: n(views), sub: `${n(last7)} in 7 days · ${n(last30)} in 30` },
    { icon: BookOpenCheck, label: "Read to the end", value: n(reads), sub: `${pct(reads)} of views` },
    { icon: Heart, label: "Found it helpful", value: n(likes), sub: `${pct(likes)} of views` },
    { icon: MessageCircle, label: "Comments", value: n(approved), sub: pending ? `${pending} waiting for review` : "none waiting" },
    { icon: Share2, label: "Shares", value: n(shares), sub: "share clicks and copied links" },
  ];

  return (
    <aside aria-label="Guide statistics (team only)" className="mb-8 rounded-3xl border border-navy-700/15 bg-navy-900/[0.03] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
          <BarChart3 className="h-4 w-4" /> Guide statistics
          <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[11px] font-medium text-white">Team only</span>
        </div>
        <Link href={`/admin/articles/${articleId}/`} className="text-sm font-medium text-navy-700 underline">
          Edit in admin
        </Link>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-slate-200 bg-white p-3">
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </dt>
            <dd className="mt-1 text-xl font-bold tabular-nums text-navy-900">{t.value}</dd>
            <dd className="text-[11px] leading-tight text-slate-500">{t.sub}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4" aria-label="Views per day, last 30 days">
        <div className="flex h-14 items-end gap-[3px]">
          {days.map((x) => (
            <div
              key={x.d}
              title={`${formatDate(new Date(x.d))}: ${x.v} view${x.v === 1 ? "" : "s"}`}
              className="flex-1 rounded-t bg-orange-500/80"
              style={{ height: `${Math.max(x.v ? 8 : 2, (x.v / max) * 100)}%`, opacity: x.v ? 1 : 0.25 }}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-slate-500">
          <span>30 days ago</span>
          <span>today</span>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-slate-500">
        {first ? `Counting since ${formatDate(first.day)}.` : "No views counted yet."} Bots and signed-in team members are not counted. A view is counted once per
        browser tab; &quot;read to the end&quot; means the reader reached the share box after the guide.
      </p>
    </aside>
  );
}
