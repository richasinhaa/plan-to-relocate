import Link from "next/link";
import { AdminPage, LinkButton, StatusPill, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";

export default async function ComparisonsAdmin() {
  const list = await prisma.comparison.findMany({ include: { cityA: true, cityB: true }, orderBy: { updatedAt: "desc" } });
  return (
    <AdminPage title="Comparisons" intro="Editorial comparison pages for approved pairs only. Everything else stays in the (noindex) comparison tool."
      actions={<LinkButton href="/admin/comparisons/new/">New comparison</LinkButton>}>
      <Table head={["Pair", "URL", "Status"]}>
        {list.map((c) => (
          <tr key={c.id}>
            <td className="px-4 py-3"><Link href={`/admin/comparisons/${c.id}/`} className="font-medium hover:underline">{c.cityA.name} vs {c.cityB.name}</Link></td>
            <td className="px-4 py-3 text-slate-600">/compare/{c.slug}/</td>
            <td className="px-4 py-3"><StatusPill status={c.status} /></td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
}
