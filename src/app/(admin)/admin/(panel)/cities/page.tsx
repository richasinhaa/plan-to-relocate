import Link from "next/link";
import { AdminPage, Button, Flash, LinkButton, ResultCount, StatusPill, Table } from "@/components/admin/ui";
import { publishAllDestinations } from "../destinations-actions";
import { prisma } from "@/lib/db";
import { dataPageReady } from "@/lib/data";

export default async function CitiesAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const cities = await prisma.city.findMany({
    orderBy: { name: "asc" },
    include: { country: { select: { name: true } }, costItems: { where: { status: "VERIFIED" }, select: { definition: { select: { category: true } } } } },
  });
  return (
    <AdminPage title="Cities" actions={
        <>
          {cities.some((c) => c.status === "DRAFT") && (
            <form action={publishAllDestinations}>
              <input type="hidden" name="kind" value="cities" />
              <Button>Publish all drafts</Button>
            </form>
          )}
          <LinkButton href="/admin/cities/new/" variant="secondary">Add city</LinkButton>
        </>
      }>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <ResultCount shown={cities.length} noun={["city", "cities"]} filters={[`${cities.filter((c) => c.status === "PUBLISHED").length} published`]} />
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
