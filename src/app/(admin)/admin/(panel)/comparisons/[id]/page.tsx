import { notFound } from "next/navigation";
import { AdminPage, Button, Checkbox, Field, Flash, Panel, Select, TextArea } from "@/components/admin/ui";
import { RowsEditor } from "@/components/admin/rows-editor";
import { prisma } from "@/lib/db";
import { saveComparison } from "../../misc-actions";

export default async function EditComparison({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const [c, cities] = await Promise.all([
    id === "new" ? null : prisma.comparison.findUnique({ where: { id }, include: { sources: true, keyword: true } }),
    prisma.city.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (id !== "new" && !c) notFound();
  const sections = (c?.sections ?? {}) as Record<string, string>;
  const opts = cities.map((x) => ({ value: x.id, label: x.name }));
  return (
    <AdminPage title={c ? `/compare/${c.slug}/` : "New comparison"} intro="The order you choose is the canonical URL; the reverse order redirects to it.">
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <form action={saveComparison} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {c && <input type="hidden" name="id" value={c.id} />}
        <div className="space-y-6">
          <Panel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select label="First city" name="cityAId" defaultValue={c?.cityAId} options={opts} />
              <Select label="Second city" name="cityBId" defaultValue={c?.cityBId} options={opts} />
            </div>
          </Panel>
          <Panel title="Content (Markdown)">
            <div className="space-y-4">
              <TextArea label="The short answer (who each city suits)" name="verdict" defaultValue={c?.verdict} rows={4} mono />
              <TextArea label="Cost of living" name="s_cost" defaultValue={sections.cost} rows={8} mono />
              <TextArea label="Housing" name="s_housing" defaultValue={sections.housing} rows={8} mono />
              <TextArea label="Lifestyle" name="s_lifestyle" defaultValue={sections.lifestyle} rows={8} mono />
              <TextArea label="Work and career" name="s_career" defaultValue={sections.career} rows={8} mono />
            </div>
          </Panel>
          <Panel title="Sources">
            <RowsEditor name="sources" addLabel="Add source"
              initial={(c?.sources ?? []).map((s) => ({ title: s.title, publisher: s.publisher, url: s.url, sourceType: s.sourceType, accessedOn: s.accessedOn.toISOString().slice(0, 10) }))}
              columns={[{ key: "title", label: "Title" }, { key: "publisher", label: "Publisher" }, { key: "url", label: "URL", type: "url" },
                { key: "sourceType", label: "Type", type: "select", width: "w-36", options: [{ value: "OFFICIAL", label: "Official" }, { value: "THIRD_PARTY", label: "Estimate" }, { value: "OWN_RESEARCH", label: "Own research" }] },
                { key: "accessedOn", label: "Accessed", type: "date", width: "w-40" }]} />
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Publishing">
            <div className="space-y-4">
              <Select label="Status" name="status" defaultValue={c?.status ?? "DRAFT"} options={["DRAFT", "PUBLISHED", "ARCHIVED"].map((s) => ({ value: s, label: s.toLowerCase() }))} />
              <Field label="Primary keyword" name="primaryKeyword" defaultValue={c?.keyword?.keyword} />
              <Field label="Meta title" name="metaTitle" defaultValue={c?.metaTitle} maxLength={60} />
              <TextArea label="Meta description" name="metaDescription" defaultValue={c?.metaDescription} rows={3} />
              <Checkbox label="Substantive update" name="substantive" />
            </div>
          </Panel>
          <Button>Save comparison</Button>
        </div>
      </form>
    </AdminPage>
  );
}
