import Link from "next/link";
import { AdminPage, Flash, LinkButton, Panel, Table } from "@/components/admin/ui";
import { CopyButton } from "@/components/admin/copy-button";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/services";

export default async function Partners({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser(can.publish);
  const { ok } = await searchParams;
  const list = await prisma.serviceProvider.findMany({ orderBy: [{ published: "desc" }, { category: "asc" }, { name: "asc" }] });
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
