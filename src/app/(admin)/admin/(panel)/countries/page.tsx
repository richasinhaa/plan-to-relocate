import Link from "next/link";
import { AdminPage, Button, Flash, LinkButton, ResultCount, StatusPill, Table } from "@/components/admin/ui";
import { publishAllDestinations } from "../destinations-actions";
import { prisma } from "@/lib/db";
import { REGION_LABELS } from "@/lib/site";

export default async function CountriesAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const countries = await prisma.country.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { cities: true } } } });
  return (
    <AdminPage title="Countries" actions={
        <>
          {countries.some((c) => c.status === "DRAFT") && (
            <form action={publishAllDestinations}>
              <input type="hidden" name="kind" value="countries" />
              <Button>Publish all drafts</Button>
            </form>
          )}
          <LinkButton href="/admin/countries/new/" variant="secondary">Add country</LinkButton>
        </>
      }>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <ResultCount shown={countries.length} noun={["country", "countries"]} filters={[`${countries.filter((c) => c.status === "PUBLISHED").length} published`]} />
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
