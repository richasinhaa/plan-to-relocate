import Link from "next/link";
import { AdminPage, LinkButton, StatusPill, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { REGION_LABELS } from "@/lib/site";

export default async function CountriesAdmin() {
  const countries = await prisma.country.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { cities: true } } } });
  return (
    <AdminPage title="Countries" actions={<LinkButton href="/admin/countries/new/">Add country</LinkButton>}>
      <Table head={["Country", "Region", "Currency", "Cities", "Status"]}>
        {countries.map((c) => (
          <tr key={c.id}>
            <td className="px-4 py-3"><Link href={`/admin/countries/${c.id}/`} className="font-medium hover:underline">{c.name}</Link></td>
            <td className="px-4 py-3 text-slate-600">{REGION_LABELS[c.region]}</td>
            <td className="px-4 py-3 text-slate-600">{c.currencyCode}</td>
            <td className="px-4 py-3 text-slate-600">{c._count.cities}</td>
            <td className="px-4 py-3"><StatusPill status={c.status} /></td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
}
