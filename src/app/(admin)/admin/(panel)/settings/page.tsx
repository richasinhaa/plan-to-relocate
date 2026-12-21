import { AdminPage, Button, Checkbox, Field, Flash, Panel, TextArea } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { currentUser, can } from "@/lib/auth";
import { isIndexable } from "@/lib/site";
import { saveSettings } from "../misc-actions";

const POSITIONS: [string, string][] = [
  ["article-top", "Article: after key takeaways"],
  ["article-mid", "Article: between sections"],
  ["article-end", "Article: end"],
  ["guide-mid", "City guide: between sections"],
  ["data-end", "Cost-of-living page: end"],
  ["hub-mid", "Section page: after list"],
  ["tool-end", "Tool page: after explanation"],
];

export default async function Settings({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const me = (await currentUser())!;
  if (!can.manageSettings(me.role)) return <AdminPage title="Settings"><p className="text-sm">Only admins can change settings.</p></AdminPage>;
  const [s, ads] = await Promise.all([prisma.siteSettings.findUnique({ where: { id: "singleton" } }), prisma.adSettings.findUnique({ where: { id: "singleton" } })]);
  const slots = (ads?.templateSlots ?? {}) as Record<string, string>;
  return (
    <AdminPage title="Settings & ads">
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <form action={saveSettings} className="max-w-3xl space-y-6">
        <Panel title="Site">
          <div className="space-y-4">
            <Field label="Contact email" name="contactEmail" type="email" defaultValue={s?.contactEmail ?? "myplantorelocate@gmail.com"} hint="Internal only: not shown on the site. Visitors use the contact form." />
            <Field label="Tagline" name="siteTagline" defaultValue={s?.siteTagline} />
            <p className="text-sm text-slate-600">
              Search engines: <strong>{isIndexable() ? "open" : "blocked (noindex)"}</strong>. Open by default in production; set SITE_INDEXABLE=false in Railway to hide the site.
            </p>
          </div>
        </Panel>
        <Panel title="Google AdSense">
          <div className="space-y-4">
            <Checkbox label="Show ads" name="adsEnabled" defaultChecked={ads?.enabled} hint="Loads the AdSense script after the page is idle. Turn on only after AdSense approval." />
            <Field label="Publisher ID" name="publisherId" defaultValue={ads?.publisherId} placeholder="ca-pub-1234567890123456" hint="Also used for /ads.txt." />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {POSITIONS.map(([key, label]) => (
                <Field key={key} label={label} name={`slot_${key}`} defaultValue={slots[key]} hint="Ad unit slot ID (leave empty to keep this position off)" />
              ))}
            </div>
            <TextArea
              label="Ad-free paths (one per line)"
              name="adFreePaths"
              defaultValue={(ads?.adFreePaths ?? []).join("\n")}
              rows={8}
              hint="Any page whose path starts with one of these shows no ads."
            />
          </div>
        </Panel>
        <Button>Save settings</Button>
      </form>
    </AdminPage>
  );
}
