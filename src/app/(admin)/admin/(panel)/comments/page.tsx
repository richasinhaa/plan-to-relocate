import Link from "next/link";
import { AdminPage, Button, Flash, Panel } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { pillarInfo } from "@/lib/site";
import { moderateComment, replyToComment } from "./actions";

const TABS = [
  { key: "PENDING", label: "Waiting for review" },
  { key: "APPROVED", label: "Published" },
  { key: "SPAM", label: "Spam" },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default async function Comments({ searchParams }: { searchParams: Promise<{ ok?: string; tab?: string }> }) {
  await requireUser(can.publish);
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.key === sp.tab) ? (sp.tab as Tab) : "PENDING";
  const [counts, list] = await Promise.all([
    prisma.comment.groupBy({ by: ["status"], _count: true }),
    prisma.comment.findMany({
      where: { status: tab },
      orderBy: { createdAt: tab === "PENDING" ? "asc" : "desc" },
      take: 200,
      include: { article: { select: { title: true, slug: true, pillar: true } } },
    }),
  ]);
  const n = (k: Tab) => counts.find((c) => c.status === k)?._count ?? 0;
  return (
    <AdminPage
      title="Comments"
      intro="Reader comments only appear on the site after you approve them. Replying approves the comment and shows your answer under it as “PlanToRelocate replied”. Don't give individual legal, tax or immigration advice in replies."
    >
      <Flash message={sp.ok} />
      <nav className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/comments/?tab=${t.key}`}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold sm:min-h-9 ${t.key === tab ? "bg-navy-900 text-white" : "border border-slate-300 bg-white text-navy-900"}`}
          >
            {t.label} ({n(t.key)})
          </Link>
        ))}
      </nav>
      {list.length === 0 && <Panel><p className="text-slate-600">Nothing here.</p></Panel>}
      <div className="grid gap-4">
        {list.map((c) => {
          const href = `/${pillarInfo(c.article.pillar).slug}/${c.article.slug}/#comments`;
          return (
            <Panel key={c.id} className={tab === "PENDING" ? "border-l-4 border-l-orange-500" : ""}>
              <div className="text-sm text-slate-500">
                On <a href={href} target="_blank" rel="noreferrer" className="font-medium text-navy-700 underline">{c.article.title}</a>
                <span> · {c.createdAt.toLocaleString("en-US", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })} UTC</span>
              </div>
              <div className="mt-2 font-semibold text-slate-900">{c.name}</div>
              <p className="mt-1 whitespace-pre-wrap break-words text-slate-800">{c.body}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(["APPROVED", "PENDING", "SPAM"] as const).filter((s) => s !== tab).map((s) => (
                  <form key={s} action={moderateComment}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="tab" value={tab} />
                    <input type="hidden" name="to" value={s} />
                    <Button variant={s === "APPROVED" ? "primary" : "secondary"}>{s === "APPROVED" ? "Approve" : s === "SPAM" ? "Spam" : "Unpublish"}</Button>
                  </form>
                ))}
                <form action={moderateComment}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="tab" value={tab} />
                  <input type="hidden" name="to" value="DELETE" />
                  <Button variant="danger">Delete</Button>
                </form>
              </div>
              {tab !== "SPAM" && (
                <details className="mt-4" open={!!c.reply}>
                  <summary className="cursor-pointer text-sm font-semibold text-navy-700">{c.reply ? "Edit reply" : "Reply"}</summary>
                  <form action={replyToComment} className="mt-2 grid gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="tab" value={tab} />
                    <textarea name="reply" rows={3} defaultValue={c.reply ?? ""} maxLength={3000} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base sm:text-sm" />
                    <div><Button>{c.reply ? "Save reply" : "Reply and approve"}</Button></div>
                  </form>
                </details>
              )}
            </Panel>
          );
        })}
      </div>
    </AdminPage>
  );
}
