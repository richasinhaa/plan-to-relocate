import { notFound } from "next/navigation";
import { AdminPage, Button, Checkbox, Field, Flash, Panel, Select, TextArea } from "@/components/admin/ui";
import { RowsEditor } from "@/components/admin/rows-editor";
import { prisma } from "@/lib/db";
import { CITY_GUIDE_SECTIONS, asGuide, asSnapshot } from "@/lib/guide";
import { MIN_CATEGORIES_FOR_DATA_PAGE, MIN_CITY_GUIDE_SECTIONS, MIN_FIGURES_FOR_DATA_PAGE } from "@/lib/site";
import { saveCity } from "../../destinations-actions";

export default async function EditCity({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const [c, countries] = await Promise.all([id === "new" ? null : prisma.city.findUnique({ where: { id } }), prisma.country.findMany({ orderBy: { name: "asc" } })]);
  if (id !== "new" && !c) notFound();
  const guide = asGuide(c?.guide);
  return (
    <AdminPage title={c?.name ?? "New city"} intro={c ? `Public page: /cities/${c.slug}/` : undefined}>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <form action={saveCity} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {c && <input type="hidden" name="id" value={c.id} />}
        <div className="space-y-6">
          <Panel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Name" name="name" defaultValue={c?.name} required />
              <Field label="Slug" name="slug" defaultValue={c?.slug} required hint="e.g. london, london-ontario" />
              <Select label="Country" name="countryId" defaultValue={c?.countryId} options={countries.map((x) => ({ value: x.id, label: x.name }))} />
              <Field label="Time zone" name="timeZone" defaultValue={c?.timeZone} required hint="IANA name, e.g. Europe/London" />
            </div>
          </Panel>
          <Panel title={`Guide sections (Markdown): at least ${MIN_CITY_GUIDE_SECTIONS} needed to publish`}>
            <div className="space-y-4">
              {CITY_GUIDE_SECTIONS.map((s) => (
                <TextArea key={s.key} label={s.title} name={`guide_${s.key}`} defaultValue={guide[s.key]} rows={s.key === "overview" ? 10 : 6} mono />
              ))}
            </div>
          </Panel>
          <Panel title="Snapshot facts">
            <RowsEditor name="snapshot" addLabel="Add fact" initial={Object.entries(asSnapshot(c?.snapshot)).map(([key, value]) => ({ key, value }))} columns={[{ key: "key", label: "Label" }, { key: "value", label: "Value" }]} />
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Publishing">
            <div className="space-y-4">
              <Select label="Status" name="status" defaultValue={c?.status ?? "DRAFT"} options={["DRAFT", "PUBLISHED", "ARCHIVED"].map((s) => ({ value: s, label: s.toLowerCase() }))} />
              <Checkbox
                label="Publish cost-of-living data page"
                name="dataPagePublished"
                defaultChecked={c?.dataPagePublished}
                hint={`Goes live only once there are ${MIN_FIGURES_FOR_DATA_PAGE}+ verified figures across ${MIN_CATEGORIES_FOR_DATA_PAGE}+ categories.`}
              />
              <Field label="Meta title" name="metaTitle" defaultValue={c?.metaTitle} maxLength={60} />
              <TextArea label="Meta description" name="metaDescription" defaultValue={c?.metaDescription} rows={3} />
              <Checkbox label="Substantive update" name="substantive" hint="Changes the public 'Last updated' date." />
            </div>
          </Panel>
          <Button>Save city</Button>
        </div>
      </form>
    </AdminPage>
  );
}
