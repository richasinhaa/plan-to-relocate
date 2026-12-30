import Link from "next/link";
import { CircleCheck, CircleAlert, ImagePlus } from "lucide-react";
import { AdminPage, Button, Flash, LinkButton } from "@/components/admin/ui";
import { currentUser, can } from "@/lib/auth";
import { bulkSchedule, clearAllSchedules } from "../actions";
import { CopyButton } from "@/components/admin/copy-button";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { CLUSTERS, GENERAL_STAGE, MIN_ARTICLES_FOR_CLUSTER, TOPICS, ownRefs, publishedRefs, refOf } from "@/lib/clusters";
import { MIN_ARTICLES_FOR_HUB, PILLARS, pillarInfo } from "@/lib/site";
import { publishProblemsFor } from "@/lib/publish-checks";
import { BulkScheduleFields, LocalTime } from "@/components/admin/local-time";

export const metadata = { title: "Publish queue" };

type Gain = { text: string; score: number };

/**
 * Drafts in the order that helps the site most: the ones that open a journey, a section or a journey stage come
 * first. Each shows what it still needs, so a draft that only lacks its image can be finished in a minute.
 */
type SeedReport = { at: string; ok: boolean; stage: string; error?: string; imported?: { articles: number; failed: { file: string; error: string }[] } };

/** What the import at the last start-up did (written by prisma/seed.mjs). */
async function lastImport(): Promise<SeedReport | null> {
  try {
    return JSON.parse(await readFile(path.join(process.cwd(), ".seed-report.json"), "utf8")) as SeedReport;
  } catch {
    return null;
  }
}

export default async function PublishQueuePage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const user = (await currentUser())!;
  const report = await lastImport();
  const [drafts, live, perPillar] = await Promise.all([
    prisma.article.findMany({
      where: { status: { in: ["DRAFT", "IN_REVIEW", "FACT_CHECKED", "NEEDS_REVIEW"] } },
      include: { sources: { select: { sourceType: true } }, keyword: { select: { keyword: true } }, featuredImage: { select: { alt: true } } },
    }),
    publishedRefs(),
    prisma.article.groupBy({ by: ["pillar"], where: { status: "PUBLISHED" }, _count: true }),
  ]);
  const pillarCount = new Map(perPillar.map((p) => [p.pillar, p._count]));

  const gains = (ref: string, pillar: (typeof PILLARS)[number]["pillar"]): Gain[] => {
    const g: Gain[] = [];
    const inSection = pillarCount.get(pillar) ?? 0;
    if (inSection < MIN_ARTICLES_FOR_HUB) g.push({ text: `Opens the ${pillarInfo(pillar).title} section`, score: 90 });
    for (const c of CLUSTERS) {
      const own = ownRefs(c);
      if (!own.includes(ref)) continue;
      const n = own.filter((r) => live.has(r)).length;
      const stage = c.stages.find((s) => s.articles.includes(ref));
      if (n < MIN_ARTICLES_FOR_CLUSTER) g.push(n + 1 >= MIN_ARTICLES_FOR_CLUSTER ? { text: `Opens the ${c.name} journey`, score: 100 } : { text: `${c.name} journey: ${n + 1} of ${MIN_ARTICLES_FOR_CLUSTER} guides to open it`, score: 50 });
      else if (stage && !stage.articles.some((r) => live.has(r))) g.push({ text: `First guide in ${c.name}: ${stage.name}`, score: 60 });
      else if (stage) g.push({ text: `${c.name}: ${stage.name}`, score: 20 });
    }
    const general = GENERAL_STAGE.get(ref);
    if (general) g.push({ text: `Shown in every country journey at "${general}"`, score: 35 });
    for (const t of TOPICS) for (const grp of t.groups) if (grp.articles.includes(ref)) g.push({ text: `${grp.name} series`, score: grp.articles.some((r) => live.has(r)) ? 10 : 30 });
    return g.sort((a, b) => b.score - a.score);
  };

  const rows = drafts
    .map((a) => {
      const ref = refOf(a);
      const g = gains(ref, a.pillar);
      const problems = publishProblemsFor(a);
      const onlyImage = problems.length > 0 && problems.every((p) => p.includes("featured image"));
      // News is time-sensitive: it goes to the top of the queue so it's published while it's still news.
      if (a.isNews) g.unshift({ text: "News: publish while it's fresh", score: 100 });
      return { a, g, problems, onlyImage, score: g.reduce((n, x) => n + x.score, 0) + (problems.length === 0 ? 15 : onlyImage ? 10 : 0) };
    })
    .sort((x, y) => y.score - x.score || x.a.title.localeCompare(y.a.title));

  const ready = rows.filter((r) => r.problems.length === 0).length;
  const imageOnly = rows.filter((r) => r.onlyImage).length;
  const scheduled = rows.filter((r) => r.a.scheduledAt).length;
  // Ready and not yet scheduled, in queue order: what bulk scheduling picks from.
  const schedulable = rows.filter((r) => r.problems.length === 0 && !r.a.scheduledAt);
  const sel = "rounded-lg border border-slate-300 bg-white px-3 py-2";

  return (
    <AdminPage
      title="Publish queue"
      actions={<span className="whitespace-nowrap"><LinkButton href="/admin/articles/?status=DRAFT" variant="secondary">All drafts</LinkButton></span>}
      intro={<>Drafts in the order that helps the site most: guides that open a journey or a section come first. {rows.length} drafts: {ready} ready to publish{scheduled ? ` (${scheduled} scheduled)` : ""}, {imageOnly} need only their image. Open a draft to schedule it on its own.</>}
    >
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      {can.publish(user.role) && (
        <div className="mb-4 rounded-2xl border border-violet-200 bg-violet-50/50 p-4">
          <h2 className="text-sm font-semibold text-navy-900">Schedule in bulk</h2>
          <p className="mt-1 text-sm text-slate-600">
            Takes the next ready drafts in the order below (best for the site first) and spaces them out. {schedulable.length} ready and not yet scheduled
            {scheduled ? `; ${scheduled} already scheduled` : ""}. Each one goes through the publish checks again at its time.
          </p>
          {schedulable.length > 0 ? (
            <form action={bulkSchedule} className="mt-3 flex flex-wrap items-end gap-2">
              {schedulable.map((r) => <input key={r.a.id} type="hidden" name="id" value={r.a.id} />)}
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">How many</span>
                <input type="number" name="count" min={1} max={Math.min(100, schedulable.length)} defaultValue={Math.min(7, schedulable.length)} required className={`${sel} w-24`} />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">One every</span>
                <select name="every" defaultValue="1" className={sel}>
                  <option value="0.5">12 hours</option>
                  <option value="1">day</option>
                  <option value="2">2 days</option>
                  <option value="3">3 days</option>
                  <option value="7">week</option>
                </select>
              </label>
              <BulkScheduleFields after={rows.reduce<Date | null>((m, r) => (r.a.scheduledAt && (!m || r.a.scheduledAt > m) ? r.a.scheduledAt : m), null)?.toISOString() ?? null} />
              <Button>Schedule</Button>
            </form>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Nothing to schedule: no draft is ready, or every ready draft is already scheduled.</p>
          )}
          {scheduled > 0 && (
            <form action={clearAllSchedules} className="mt-3">
              <Button variant="secondary">Cancel all {scheduled} schedules</Button>
            </form>
          )}
        </div>
      )}
      {report && (
        <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${report.ok ? "border-slate-200 bg-white text-slate-600" : "border-red-200 bg-red-50 text-red-800"}`}>
          <p>
            Import from the repository at the last deploy ({new Date(report.at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}):{" "}
            {report.imported ? `${report.imported.articles} drafts added or refreshed` : "did not reach the articles"}
            {report.imported?.failed.length ? `, ${report.imported.failed.length} could not be imported` : ""}
            {report.error ? `. Stopped with: ${report.error}` : "."}
          </p>
          {report.imported?.failed.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {report.imported.failed.slice(0, 20).map((f) => <li key={f.file}><span className="font-mono">{f.file}</span>: {f.error}</li>)}
            </ul>
          ) : null}
        </div>
      )}
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">No drafts waiting. Everything is published.</p>
      ) : (
        <ol className="space-y-3">
          {rows.map(({ a, g, problems, onlyImage }, i) => (
            <li key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 w-6 shrink-0 text-right text-sm font-bold tabular-nums text-slate-400">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/admin/articles/${a.id}/`} className="font-semibold text-navy-900 hover:underline">{a.title}</Link>
                    <CopyButton text={a.title} iconOnly />
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{pillarInfo(a.pillar).title}</div>
                  {g.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {g.slice(0, 3).map((x) => (
                        <li key={x.text} className={`rounded-full px-2.5 py-1 text-xs font-medium ${x.score >= 60 ? "bg-orange-100 text-orange-800" : "bg-slate-100 text-slate-700"}`}>{x.text}</li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-2 text-sm">
                    {a.scheduledAt ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-violet-700"><CircleCheck className="h-4 w-4" aria-hidden /> Scheduled · <LocalTime iso={a.scheduledAt.toISOString()} /></span>
                    ) : problems.length === 0 ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700"><CircleCheck className="h-4 w-4" aria-hidden /> Ready to publish</span>
                    ) : onlyImage ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-sky-700"><ImagePlus className="h-4 w-4" aria-hidden /> Needs only {problems[0]}</span>
                    ) : (
                      <span className="inline-flex items-start gap-1.5 text-amber-800"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> Needs {problems.join(", ")}</span>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </AdminPage>
  );
}
