import { AdminPage, Button, Field, Flash, Panel, Select, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { CATEGORY_LABELS } from "@/lib/site";
import { saveDefinition } from "../actions";

export default async function Definitions({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const defs = await prisma.costItemDefinition.findMany({ orderBy: [{ category: "asc" }, { label: "asc" }], include: { _count: { select: { items: true } } } });
  return (
    <AdminPage title="Item definitions" intro="Every city measures the same items, so figures can be compared. Define each one precisely.">
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <Table head={["Key", "Label", "Category", "Unit", "Figures"]}>
        {defs.map((d) => (
          <tr key={d.id}>
            <td className="px-4 py-3 font-mono text-xs">{d.key}</td>
            <td className="px-4 py-3">{d.label}<div className="text-xs text-slate-500">{d.description}</div></td>
            <td className="px-4 py-3 text-slate-600">{CATEGORY_LABELS[d.category]}</td>
            <td className="px-4 py-3 text-slate-600">{d.unit}</td>
            <td className="px-4 py-3 text-slate-600">{d._count.items}</td>
          </tr>
        ))}
      </Table>
      <Panel title="Add or update a definition" className="mt-6">
        <form action={saveDefinition} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Key" name="key" required hint="Existing key = update. e.g. rent_1bed_centre_monthly" />
          <Field label="Label" name="label" required />
          <Select label="Category" name="category" options={Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }))} />
          <Field label="Unit" name="unit" required placeholder="per month" />
          <div className="sm:col-span-2"><Field label="Exact definition" name="description" /></div>
          <div><Button>Save definition</Button></div>
        </form>
      </Panel>
    </AdminPage>
  );
}
