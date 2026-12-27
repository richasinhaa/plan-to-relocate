import Link from "next/link";
import { AdminPage, Flash, LinkButton, Panel, Table } from "@/components/admin/ui";
import { CopyButton } from "@/components/admin/copy-button";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { SERVICE_COUNTRIES, categoryLabel } from "@/lib/services";
import { formatDate } from "@/lib/format";
import { setApplicationStatus } from "./actions";

export default async function Partners({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser(can.publish);
  const { ok } = await searchParams;
  const [list, apps] = await Promise.all([
    prisma.serviceProvider.findMany({ orderBy: [{ published: "desc" }, { category: "asc" }, { name: "asc" }] }),
    prisma.partnerApplication.findMany({ where: { status: { in: ["NEW", "REVIEWED"] } }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return (
    <AdminPage
      title="Partners and services"
      actions={<LinkButton href="/admin/partners/new/">Add provider</LinkButton>}
      intro={
        <>
          Providers listed on <Link href="/services/" className="underline" target="_blank">Find relocation services</Link> and shown as cards in articles. Add only
          companies you have checked. To show one inside an article, paste its code (for example <code>[[partner:wise]]</code>) on its own line in the article body.
        </>
      }
    >
      <Flash message={ok} />
      {apps.length > 0 && (
        <section id="applications" className="mb-8">
          <h2 className="mb-3 text-lg font-bold text-navy-900">
            Listing applications <span className="text-sm font-normal text-slate-500">· {apps.filter((a) => a.status === "NEW").length} new, from the <Link href="/services/list-your-company/" className="underline" target="_blank">List your company</Link> page</span>
          </h2>
          <ul className="space-y-3">
            {apps.map((a) => (
              <li key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-semibold text-navy-900">{a.company}</span>{" "}
                    <span className="text-slate-500">· {categoryLabel(a.category)} · {a.countries.map((s) => SERVICE_COUNTRIES.find((c) => c.slug === s)?.short ?? "Other").join(", ")}</span>
                    {a.status === "NEW" && <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">New</span>}
                  </div>
                  <span className="text-xs text-slate-500">{formatDate(a.createdAt)}</span>
                </div>
                <div className="mt-1 break-all text-slate-600"><a href={a.website} target="_blank" rel="noopener noreferrer nofollow" className="underline">{a.website}</a></div>
                <div className="mt-1 text-slate-600">{a.contactName} · <a href={`mailto:${a.email}`} className="underline">{a.email}</a>{a.phone ? ` · ${a.phone}` : ""}</div>
                {a.registration && <div className="mt-1 text-slate-700"><b>Registration:</b> {a.registration}</div>}
                {a.message && <p className="mt-1 whitespace-pre-line text-slate-700">{a.message}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <LinkButton href={`/admin/partners/new/?from=${a.id}`}>Add as provider</LinkButton>
                  {(["REVIEWED", "LISTED", "DECLINED"] as const).filter((s) => s !== a.status).map((s) => (
                    <form key={s} action={setApplicationStatus}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="status" value={s} />
                      <button className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-50">{s === "REVIEWED" ? "Mark reviewed" : s === "LISTED" ? "Mark listed" : "Decline"}</button>
                    </form>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {list.length === 0 ? (
        <Panel>
          <p className="text-slate-600">
            No providers yet. When you join an affiliate programme or agree a listing, add the company here with your affiliate link. The country pages already
            show how readers can check a provider on official registers, so they are useful before anything is listed.
          </p>
        </Panel>
      ) : (
        <Table head={["Provider", "Category", "Countries", "Type", "Clicks", "Status", "Article code"]}>
          {list.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3"><Link href={`/admin/partners/${p.id}/`} className="font-medium hover:underline">{p.name}</Link></td>
              <td className="px-4 py-3 text-slate-600">{categoryLabel(p.category)}</td>
              <td className="px-4 py-3 text-slate-600">{p.countries.join(", ")}</td>
              <td className="px-4 py-3 text-slate-600">{p.sponsored ? "Sponsored" : p.affiliateUrl ? "Affiliate" : "Listing"}</td>
              <td className="px-4 py-3 tabular-nums">{p.clicks}</td>
              <td className="px-4 py-3">{p.published ? <span className="text-emerald-700">Live</span> : <span className="text-slate-500">Hidden</span>}</td>
              <td className="px-4 py-3"><span className="inline-flex items-center gap-1"><code className="text-xs">[[partner:{p.slug}]]</code><CopyButton text={`[[partner:${p.slug}]]`} iconOnly /></span></td>
            </tr>
          ))}
        </Table>
      )}
    </AdminPage>
  );
}
