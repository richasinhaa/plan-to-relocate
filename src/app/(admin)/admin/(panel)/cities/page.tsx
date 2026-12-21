import Link from "next/link";
import { AdminPage, LinkButton, StatusPill, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { dataPageReady } from "@/lib/data";

export default async function CitiesAdmin() {
  const cities = await prisma.city.findMany({
    orderBy: { name: "asc" },
    include: { country: { select: { name: true } }, costItems: { where: { status: "VERIFIED" }, select: { definition: { select: { category: true } } } } },
  });
  return (
    <AdminPage title="Cities" actions={<LinkButton href="/admin/cities/new/">Add city</LinkButton>}>
      <Table head={["City", "Country", "Verified figures", "Data page", "Status"]}>
        {cities.map((c) => (
          <tr key={c.id}>
            <td className="px-4 py-3"><Link href={`/admin/cities/${c.id}/`} className="font-medium hover:underline">{c.name}</Link></td>
            <td className="px-4 py-3 text-slate-600">{c.country.name}</td>
            <td className="px-4 py-3"><Link href={`/admin/data/?city=${c.id}`} className="underline">{c.costItems.length}</Link></td>
            <td className="px-4 py-3 text-slate-600">{c.dataPagePublished ? (dataPageReady(c.costItems) ? "Live" : "On, but not enough data") : "Off"}</td>
            <td className="px-4 py-3"><StatusPill status={c.status} /></td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
}
