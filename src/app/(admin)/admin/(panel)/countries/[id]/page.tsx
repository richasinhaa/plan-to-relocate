import { notFound } from "next/navigation";
import { AdminPage, Button, Checkbox, Field, Flash, Panel, Select, TextArea } from "@/components/admin/ui";
import { RowsEditor } from "@/components/admin/rows-editor";
import { prisma } from "@/lib/db";
import { asLinks, asSnapshot } from "@/lib/guide";
import { REGION_LABELS } from "@/lib/site";
import { saveCountry } from "../../destinations-actions";

export default async function EditCountry({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const c = id === "new" ? null : await prisma.country.findUnique({ where: { id } });
  if (id !== "new" && !c) notFound();
  return (
    <AdminPage title={c?.name ?? "New country"} intro={c ? `Public page: /countries/${c.slug}/` : undefined}>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <form action={saveCountry} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {c && <input type="hidden" name="id" value={c.id} />}
        <div className="space-y-6">
          <Panel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Name" name="name" defaultValue={c?.name} required />
              <Field label="Slug" name="slug" defaultValue={c?.slug} required hint="e.g. united-arab-emirates" />
              <Field label="ISO code" name="isoCode" defaultValue={c?.isoCode} required hint="ISO 3166-1 alpha-2, e.g. AE" />
              <Field label="Currency" name="currencyCode" defaultValue={c?.currencyCode} required hint="ISO 4217, e.g. AED" />
              <Select label="Region" name="region" defaultValue={c?.region ?? "EUROPE"} options={Object.entries(REGION_LABELS).map(([value, label]) => ({ value, label }))} />
              <Select label="Units" name="units" defaultValue={c?.units ?? "METRIC"} options={[{ value: "METRIC", label: "Metric" }, { value: "IMPERIAL", label: "Imperial" }]} />
            </div>
          </Panel>
          <Panel title="Overview (Markdown)">
            <TextArea label="Overview" name="overview" defaultValue={c?.overview} rows={18} mono hint="Required before publishing. Original research only: no copied text." />
          </Panel>
          <Panel title="Official sources">
            <RowsEditor name="officialLinks" addLabel="Add official link" initial={asLinks(c?.officialLinks)} columns={[{ key: "label", label: "Label" }, { key: "url", label: "URL", type: "url" }]} />
          </Panel>
          <Panel title="Snapshot facts">
            <RowsEditor name="snapshot" addLabel="Add fact" initial={Object.entries(asSnapshot(c?.snapshot)).map(([key, value]) => ({ key, value }))} columns={[{ key: "key", label: "Label" }, { key: "value", label: "Value" }]} />
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Publishing">
            <div className="space-y-4">
              <Select label="Status" name="status" defaultValue={c?.status ?? "DRAFT"} options={["DRAFT", "PUBLISHED", "ARCHIVED"].map((s) => ({ value: s, label: s.toLowerCase() }))} />
              <Field label="Meta title" name="metaTitle" defaultValue={c?.metaTitle} maxLength={60} />
              <TextArea label="Meta description" name="metaDescription" defaultValue={c?.metaDescription} rows={3} />
              <Checkbox label="Substantive update" name="substantive" hint="Changes the public 'Last updated' date." />
            </div>
          </Panel>
          <Button>Save country</Button>
        </div>
      </form>
    </AdminPage>
  );
}
