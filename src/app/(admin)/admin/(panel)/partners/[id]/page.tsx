import { notFound } from "next/navigation";
import { AdminPage, Button, Checkbox, Field, Flash, Panel, Select, TextArea } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { SERVICE_CATEGORIES, SERVICE_COUNTRIES } from "@/lib/services";
import { deleteProvider, saveProvider } from "../actions";

export default async function EditProvider({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string; from?: string }> }) {
  await requireUser(can.publish);
  const { id } = await params;
  const { ok, error, from } = await searchParams;
  const found = id === "new" ? null : await prisma.serviceProvider.findUnique({ where: { id } });
  // "Add as provider" from a listing application fills in what the company told us; everything is still checked here.
  const app = id === "new" && from ? await prisma.partnerApplication.findUnique({ where: { id: from } }) : null;
  const p = found ?? (app ? {
    name: app.company,
    slug: app.company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40),
    category: app.category,
    website: app.website,
    countries: app.countries.map((s) => SERVICE_COUNTRIES.find((c) => c.slug === s)?.iso).filter((x): x is (typeof SERVICE_COUNTRIES)[number]["iso"] => Boolean(x)) as string[],
    verification: app.registration ?? "",
  } as Partial<NonNullable<typeof found>> : null);
  if (id !== "new" && !p) notFound();
  const countries = [...SERVICE_COUNTRIES.map((c) => ({ iso: c.iso as string, name: c.name })), { iso: "GLOBAL", name: "Worldwide (every country page)" }];
  return (
    <AdminPage title={found?.name ?? "Add provider"}>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <form action={saveProvider} className="max-w-3xl space-y-6">
        {found && <input type="hidden" name="id" value={found.id} />}
        <Panel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Company name" name="name" defaultValue={p?.name} required />
            <Field label="Slug" name="slug" defaultValue={p?.slug} required hint="Short id, e.g. wise. Used in /go/slug/ and [[partner:slug]]" />
            <Select label="Category" name="category" defaultValue={p?.category ?? "MOVERS"} options={SERVICE_CATEGORIES.map((c) => ({ value: c.key, label: c.label }))} />
            <Field label="Order on page" name="sortOrder" type="number" defaultValue={p?.sortOrder ?? 0} hint="Lower numbers show first" />
          </div>
          <div className="mt-4 space-y-4">
            <TextArea label="Summary (1–2 factual sentences, max 400 characters)" name="summary" defaultValue={p?.summary} rows={3} hint="What they do and for whom. No claims like 'best' or 'cheapest' unless you can prove them." />
            <Field label="Official website" name="website" type="url" defaultValue={p?.website} required placeholder="https://" />
            <Field label="Affiliate link (optional)" name="affiliateUrl" type="url" defaultValue={p?.affiliateUrl} placeholder="https://" hint="Your tracking link from the affiliate programme. If set, readers go here and the card is labelled 'Affiliate link'." />
            <Checkbox label="Sponsored (paid placement)" name="sponsored" defaultChecked={p?.sponsored} hint="Tick if the company pays to be listed. The card is then labelled 'Sponsored'." />
          </div>
        </Panel>
        <Panel title="Countries">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {countries.map((c) => (
              <label key={c.iso} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="countries" value={c.iso} defaultChecked={p?.countries.includes(c.iso)} className="h-5 w-5 rounded border-slate-300 sm:h-4 sm:w-4" />
                {c.name}
              </label>
            ))}
          </div>
        </Panel>
        <Panel title="How you checked them">
          <div className="space-y-4">
            <TextArea label="Verification note (shown on the card)" name="verification" defaultValue={p?.verification} rows={2} hint="E.g. 'Authorized by the FCA, firm reference 900507' or 'USDOT 1234567, active on FMCSA'. Required before publishing." />
            <Field label="Checked on" name="verifiedOn" type="date" defaultValue={p?.verifiedOn?.toISOString().slice(0, 10)} />
            <Checkbox label="Show on the site" name="published" defaultChecked={p?.published} />
          </div>
        </Panel>
        <Button>Save provider</Button>
      </form>
      {found && (
        <form action={deleteProvider} className="mt-8">
          <input type="hidden" name="id" value={found.id} />
          <Button variant="danger">Delete provider</Button>
        </form>
      )}
    </AdminPage>
  );
}
