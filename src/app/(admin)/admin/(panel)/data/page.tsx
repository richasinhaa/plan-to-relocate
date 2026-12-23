import Link from "next/link";
import { Dropdown } from "@/components/dropdown";
import { AdminPage, Button, Field, Flash, LinkButton, Panel, Select, StatusPill, Table, TextArea } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { currentUser, can } from "@/lib/auth";
import { CATEGORY_LABELS, MIN_CATEGORIES_FOR_DATA_PAGE, MIN_FIGURES_FOR_DATA_PAGE } from "@/lib/site";
import { formatDate, formatMoney } from "@/lib/format";
import { addFigure, retireFigure, verifyFigure } from "./actions";

type Props = { searchParams: Promise<{ city?: string; country?: string; ok?: string; error?: string; all?: string }> };

export default async function DataAdmin({ searchParams }: Props) {
  const { city, country, ok, error, all } = await searchParams;
  const user = (await currentUser())!;
  const [cities, countries, definitions] = await Promise.all([
    prisma.city.findMany({ orderBy: { name: "asc" }, include: { country: true } }),
    prisma.country.findMany({ orderBy: { name: "asc" } }),
    prisma.costItemDefinition.findMany({ orderBy: [{ category: "asc" }, { label: "asc" }] }),
  ]);
  const selectedCity = cities.find((c) => c.id === city);
  const selectedCountry = countries.find((c) => c.id === country);
  const items =
    selectedCity || selectedCountry
      ? await prisma.costItem.findMany({
          where: {
            ...(selectedCity ? { cityId: selectedCity.id } : { countryId: selectedCountry!.id, cityId: null }),
            ...(all ? {} : { status: { not: "RETIRED" } }),
          },
          include: { definition: true },
          orderBy: [{ definition: { category: "asc" } }, { definition: { label: "asc" } }, { createdAt: "desc" }],
        })
      : [];
  const verified = items.filter((i) => i.status === "VERIFIED");
  const cats = new Set(verified.map((i) => i.definition.category));
  const currency = selectedCity?.country.currencyCode ?? selectedCountry?.currencyCode ?? "";

  return (
    <AdminPage title="Cost data" actions={<LinkButton href="/admin/data/definitions/" variant="secondary">Item definitions</LinkButton>}
      intro="Every figure needs a source, reference period and retrieved date. Only verified figures appear on the site.">
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <form className="mb-6 flex flex-wrap gap-2 text-sm">
        <div className="w-56"><Dropdown name="city" ariaLabel="City" defaultValue={city ?? ""} options={[{ value: "", label: "Choose a city…" }, ...cities.map((c) => ({ value: c.id, label: c.name }))]} className="rounded-lg px-3 py-2" /></div>
        <button className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium">Open</button>
        <span className="self-center text-slate-400">or</span>
        <div className="w-56"><Dropdown name="country" ariaLabel="Country" defaultValue={country ?? ""} options={[{ value: "", label: "Country-level data…" }, ...countries.map((c) => ({ value: c.id, label: c.name }))]} className="rounded-lg px-3 py-2" /></div>
      </form>

      {(selectedCity || selectedCountry) && (
        <>
          <p className="mb-3 text-sm text-slate-600">
            {verified.length} verified figures in {cats.size} categories. The public data page needs {MIN_FIGURES_FOR_DATA_PAGE}+ figures across {MIN_CATEGORIES_FOR_DATA_PAGE}+ categories.{" "}
            <Link href={`/admin/data/?${city ? `city=${city}` : `country=${country}`}&all=1`} className="underline">Show retired</Link>
          </p>
          <Table head={["Item", "Value", "Source", "Period", "Status", ""]}>
            {items.map((i) => (
              <tr key={i.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{i.definition.label}</div>
                  <div className="text-xs text-slate-500">{CATEGORY_LABELS[i.definition.category]}</div>
                </td>
                <td className="tabular px-4 py-3">{formatMoney(Number(i.value), i.currencyCode)}</td>
                <td className="px-4 py-3 text-xs">
                  <a href={i.sourceUrl} target="_blank" rel="noopener" className="underline">{i.sourceName}</a>
                  <div className="text-slate-500">{i.sourceType.replace("_", " ").toLowerCase()} · retrieved {formatDate(i.retrievedOn)}</div>
                  {i.status === "VERIFIED" && i.verifiedById && i.verifiedById === i.createdById && (
                    <div className="text-amber-700">Verified by the same person who entered it</div>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">{i.referencePeriod}</td>
                <td className="px-4 py-3"><StatusPill status={i.status} /></td>
                <td className="px-4 py-3">
                  <form className="flex gap-2">
                    <input type="hidden" name="id" value={i.id} />
                    {i.status === "DRAFT" && can.verifyData(user.role) && <Button formAction={verifyFigure}>Verify</Button>}
                    {i.status !== "RETIRED" && can.editData(user.role) && <Button variant="secondary" formAction={retireFigure}>Retire</Button>}
                  </form>
                </td>
              </tr>
            ))}
          </Table>

          {can.editData(user.role) && (
            <Panel title="Add a figure" className="mt-6">
              {definitions.length === 0 ? (
                <p className="text-sm text-slate-600">Create item definitions first.</p>
              ) : (
                <form action={addFigure} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {selectedCity ? <input type="hidden" name="cityId" value={selectedCity.id} /> : <input type="hidden" name="countryId" value={selectedCountry!.id} />}
                  <div className="sm:col-span-3">
                    <Select label="Item" name="definitionId" options={definitions.map((d) => ({ value: d.id, label: `${CATEGORY_LABELS[d.category]}: ${d.label} (${d.unit})` }))} />
                  </div>
                  <Field label="Value" name="value" type="number" step="any" required />
                  <Field label="Currency" name="currencyCode" defaultValue={currency} required />
                  <Select label="Source type" name="sourceType" options={[{ value: "OFFICIAL", label: "Official" }, { value: "THIRD_PARTY", label: "Third-party estimate" }, { value: "OWN_RESEARCH", label: "Own research" }]} />
                  <Field label="Range low (optional)" name="valueLow" type="number" step="any" />
                  <Field label="Range high (optional)" name="valueHigh" type="number" step="any" />
                  <Field label="Reference period" name="referencePeriod" required placeholder="2026-Q3" />
                  <Field label="Source name" name="sourceName" required placeholder="Office for National Statistics" />
                  <Field label="Source URL" name="sourceUrl" type="url" required />
                  <Field label="Retrieved on" name="retrievedOn" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
                  <Field label="Licence" name="sourceLicence" placeholder="Open Government Licence v3.0" />
                  <div className="sm:col-span-2">
                    <TextArea label="Method / notes" name="method" rows={2} />
                  </div>
                  <div className="sm:col-span-3"><Button>Add as draft</Button></div>
                </form>
              )}
            </Panel>
          )}
        </>
      )}
    </AdminPage>
  );
}
