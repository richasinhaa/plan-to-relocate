import Link from "next/link";
import { AdminPage, Flash, LinkButton, Panel, Table } from "@/components/admin/ui";
import { LocalTime } from "@/components/admin/local-time";
import { prisma } from "@/lib/db";
import { pushConfig } from "@/lib/push";
import { MarkSubscribersSeen } from "@/components/admin/chat-inbox";
import { can, currentUser } from "@/lib/auth";
import { CampaignStatus } from "@/components/admin/push-form";

export const metadata = { title: "Push notifications" };

const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "–");
const num = (n: number) => n.toLocaleString("en-US");
const COUNTRY = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (c: string | null) => {
  if (!c) return "Unknown";
  try {
    return COUNTRY.of(c) ?? c;
  } catch {
    return c;
  }
};

function Breakdown({ title, rows, total }: { title: string; rows: { label: string; n: number }[]; total: number }) {
  return (
    <Panel title={title}>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">No subscribers yet.</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="flex justify-between gap-2">
                <span className="truncate text-slate-700">{r.label}</span>
                <span className="tabular-nums text-slate-500">{num(r.n)} · {pct(r.n, total)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                <div className="h-1.5 rounded-full bg-orange-400" style={{ width: `${total ? (r.n / total) * 100 : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default async function PushPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; page?: string }> }) {
  const { ok, error, page } = await searchParams;
  const user = await currentUser();
  const cfg = await pushConfig();
  const p = Math.max(1, Number(page) || 1);
  const PER = 25;
  const now = Date.now();
  const day = (n: number) => new Date(now - n * 86_400_000);
  const active = { active: true };
  const [total, ever, gone, today, week, month, byCountry, byBrowser, byDevice, byOs, bySource, daily, campaigns, campaignCount, sums, latest] = await Promise.all([
    prisma.pushSubscriber.count({ where: active }),
    prisma.pushSubscriber.count(),
    prisma.pushSubscriber.count({ where: { active: false } }),
    prisma.pushSubscriber.count({ where: { createdAt: { gte: day(1) } } }),
    prisma.pushSubscriber.count({ where: { createdAt: { gte: day(7) } } }),
    prisma.pushSubscriber.count({ where: { createdAt: { gte: day(30) } } }),
    prisma.pushSubscriber.groupBy({ by: ["country"], where: active, _count: true, orderBy: { _count: { country: "desc" } }, take: 8 }),
    prisma.pushSubscriber.groupBy({ by: ["browser"], where: active, _count: true, orderBy: { _count: { browser: "desc" } }, take: 8 }),
    prisma.pushSubscriber.groupBy({ by: ["device"], where: active, _count: true, orderBy: { _count: { device: "desc" } } }),
    prisma.pushSubscriber.groupBy({ by: ["os"], where: active, _count: true, orderBy: { _count: { os: "desc" } }, take: 8 }),
    prisma.pushSubscriber.groupBy({ by: ["sourcePath"], where: active, _count: true, orderBy: { _count: { sourcePath: "desc" } }, take: 8 }),
    prisma.$queryRaw<{ d: Date; n: bigint }[]>`SELECT date_trunc('day', "createdAt") AS d, count(*) AS n FROM "PushSubscriber" WHERE "createdAt" >= ${day(30)} GROUP BY 1 ORDER BY 1`,
    prisma.pushCampaign.findMany({ where: { source: { not: "test" } }, orderBy: [{ createdAt: "desc" }], skip: (p - 1) * PER, take: PER }),
    prisma.pushCampaign.count({ where: { source: { not: "test" } } }),
    prisma.pushCampaign.aggregate({ where: { status: "SENT", source: { not: "test" } }, _count: true, _sum: { sent: true, delivered: true, clicked: true } }),
    prisma.pushSubscriber.findMany({ where: { active: true, isTester: false }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, country: true, browser: true, os: true, device: true, sourcePath: true, createdAt: true } }),
  ]);
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    return { key, n: Number(daily.find((r) => r.d.toISOString().slice(0, 10) === key)?.n ?? 0) };
  });
  const peak = Math.max(1, ...days.map((d) => d.n));
  const sent = sums._sum.sent ?? 0;
  const delivered = sums._sum.delivered ?? 0;
  const clicked = sums._sum.clicked ?? 0;
  const dailyTime = `${String(Math.floor(cfg.dailyAtMinute / 60)).padStart(2, "0")}:${String(cfg.dailyAtMinute % 60).padStart(2, "0")} UTC`;

  return (
    <AdminPage
      title="Push notifications"
      intro={<>Browser notifications to people who said yes on the site. {cfg.dailyAuto ? <>The guide of the day goes out automatically at {dailyTime} (newest guide not pushed yet).</> : <>The automatic guide of the day is off.</>}</>}
      actions={<div className="flex gap-2"><LinkButton href="/admin/push/settings/" variant="secondary">Settings</LinkButton><LinkButton href="/admin/push/new/">New notification</LinkButton></div>}
    >
      {user && can.seeSubscriberBell(user.role) && <MarkSubscribersSeen />}
      <Flash message={ok} />
      <Flash message={error} tone="error" />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          ["Subscribers", num(total), `${num(ever)} ever`],
          ["New today", num(today), "last 24 hours"],
          ["New this week", num(week), `${num(month)} in 30 days`],
          ["Unsubscribed", num(gone), pct(gone, ever) + " of all"],
          ["Notifications sent", num(sums._count), `${num(sent)} pushes`],
          ["Click rate", pct(clicked, delivered || sent), `${num(clicked)} clicks`],
        ].map(([k, v, s]) => (
          <div key={k} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-navy-900">{v}</div>
            <div className="text-xs text-slate-500">{s}</div>
          </div>
        ))}
      </div>

      <Panel title="New subscribers, last 30 days" className="mb-6">
        <div className="flex h-32 items-end gap-1" role="img" aria-label="New subscribers per day for the last 30 days">
          {days.map((d) => (
            <div key={d.key} className="group relative flex-1">
              <div className="rounded-t bg-orange-400/80 group-hover:bg-orange-500" style={{ height: `${Math.max(d.n ? 6 : 2, (d.n / peak) * 120)}px` }} />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-navy-900 px-2 py-1 text-xs text-white group-hover:block">
                {d.key}: {d.n}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-slate-400"><span>{days[0].key}</span><span>today</span></div>
      </Panel>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Breakdown title="Countries" total={total} rows={byCountry.map((r) => ({ label: countryName(r.country), n: r._count }))} />
        <Breakdown title="Browsers" total={total} rows={byBrowser.map((r) => ({ label: r.browser ?? "Unknown", n: r._count }))} />
        <Breakdown title="Devices and systems" total={total} rows={[...byDevice.map((r) => ({ label: r.device ?? "Unknown", n: r._count })), ...byOs.slice(0, 4).map((r) => ({ label: r.os ?? "Unknown", n: r._count }))]} />
        <Breakdown title="Where they subscribed" total={total} rows={bySource.map((r) => ({ label: r.sourcePath ?? "Unknown", n: r._count }))} />
      </div>

      <h2 className="mb-3 text-lg font-semibold text-navy-900">Latest subscribers</h2>
      <div className="mb-6">
        {latest.length === 0 ? (
          <p className="text-sm text-slate-500">No subscribers yet.</p>
        ) : (
          <Table head={["Country", "Browser", "Subscribed on", "When"]}>
            {latest.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">{countryName(s.country)}</td>
                <td className="px-4 py-3 text-sm">{s.browser ?? "Unknown"} on {s.os ?? "Unknown"} ({s.device ?? "unknown"})</td>
                <td className="px-4 py-3 text-sm">{s.sourcePath ?? "–"}</td>
                <td className="px-4 py-3 text-xs text-slate-600"><LocalTime iso={s.createdAt.toISOString()} /></td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      <h2 className="mb-3 text-lg font-semibold text-navy-900">Notifications</h2>
      {campaigns.length === 0 ? (
        <p className="text-sm text-slate-500">None yet. <Link href="/admin/push/new/" className="underline">Write the first one</Link>.</p>
      ) : (
        <Table head={["Notification", "Status", "When", "Sent", "Delivered", "Clicked", "Click rate"]}>
          {campaigns.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-3">
                <Link href={`/admin/push/${c.id}/`} className="font-medium hover:underline">{c.title}</Link>
                <div className="text-xs text-slate-500">{c.source === "daily" ? "Guide of the day (automatic)" : c.body.slice(0, 80)}</div>
              </td>
              <td className="px-4 py-3"><CampaignStatus status={c.status} /></td>
              <td className="px-4 py-3 text-xs text-slate-600">
                {c.sentAt ? <LocalTime iso={c.sentAt.toISOString()} /> : c.scheduledAt ? <LocalTime iso={c.scheduledAt.toISOString()} /> : "–"}
              </td>
              <td className="px-4 py-3 tabular-nums">{c.status === "DRAFT" ? "–" : `${num(c.sent)}${c.total ? ` / ${num(c.total)}` : ""}`}</td>
              <td className="px-4 py-3 tabular-nums">{num(c.delivered)}</td>
              <td className="px-4 py-3 tabular-nums">{num(c.clicked)}</td>
              <td className="px-4 py-3 tabular-nums">{pct(c.clicked, c.delivered || c.sent)}</td>
            </tr>
          ))}
        </Table>
      )}
      {campaignCount > PER && (
        <div className="mt-3 flex gap-3 text-sm">
          {p > 1 && <Link href={`/admin/push/?page=${p - 1}`} className="underline">Newer</Link>}
          {p * PER < campaignCount && <Link href={`/admin/push/?page=${p + 1}`} className="underline">Older</Link>}
        </div>
      )}
    </AdminPage>
  );
}
