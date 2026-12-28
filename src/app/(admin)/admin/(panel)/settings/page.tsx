import Link from "next/link";
import { AdminPage, Button, Checkbox, Field, Flash, Panel, Select, TextArea } from "@/components/admin/ui";
import { homeImageSlots } from "@/lib/home-images";
import { categoryLabel } from "@/lib/services";
import { prisma } from "@/lib/db";
import { currentUser, can } from "@/lib/auth";
import { isIndexable } from "@/lib/site";
import { saveSettings, submitSitemapToIndexNow, testEmail } from "../misc-actions";
import { emailConfig } from "@/lib/email";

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
  const [s, ads, media, countries] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: "singleton" } }),
    prisma.adSettings.findUnique({ where: { id: "singleton" } }),
    prisma.media.findMany({ select: { id: true, key: true, alt: true, url: true }, orderBy: { createdAt: "desc" } }),
    prisma.country.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const home = (s?.homeImages ?? {}) as Record<string, string>;
  const mediaOptions = [{ value: "", label: "No photo (branded panel)" }, ...media.map((m) => ({ value: m.id, label: `${m.alt || m.key}`.slice(0, 80) }))];
  const slots = (ads?.templateSlots ?? {}) as Record<string, string>;
  const mail = emailConfig();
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
        <Panel title="Homepage photos">
          <p className="mb-4 text-sm text-slate-600">
            Upload photos in <Link href="/admin/media/" className="underline">Media</Link> first (with alt text), then pick one for each spot. Spots without a photo show a branded panel.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {homeImageSlots(countries, categoryLabel).map((slot) => {
              const current = media.find((m) => m.id === home[slot.key]);
              return (
                <div key={slot.key} className="flex gap-3">
                  {current ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={current.url} alt="" className="mt-6 h-14 w-20 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="mt-6 h-14 w-20 shrink-0 rounded-lg bg-slate-100" />
                  )}
                  <div className="min-w-0 flex-1">
                    <Select label={slot.label} name={`home_${slot.key}`} defaultValue={home[slot.key] ?? ""} options={mediaOptions} hint={slot.hint} />
                  </div>
                </div>
              );
            })}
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
      <form action={testEmail} id="email" className="mt-6 max-w-3xl scroll-mt-24">
        <Panel title="Email (Resend)">
          <ul className="mb-4 space-y-1 text-sm text-slate-700">
            <li>RESEND_API_KEY: <strong>{mail.apiKey ? "set" : "missing"}</strong></li>
            <li>EMAIL_FROM: <strong>{mail.from ?? "missing"}</strong>{mail.fromDomain ? ` (domain ${mail.fromDomain}, must be verified in Resend → Domains)` : ""}</li>
            <li>Enquiries go to: <strong>{mail.teamInbox ?? "nobody (set ENQUIRY_EMAIL or ADMIN_EMAIL)"}</strong></li>
            <li>Newsletter audience: <strong>{mail.audience ? "set" : "not set (optional)"}</strong></li>
          </ul>
          {!mail.apiKey || !mail.from ? (
            <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">No email can be sent until both RESEND_API_KEY and EMAIL_FROM are set in Railway → Variables.</p>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field label="Send a test email to" name="to" type="email" defaultValue={mail.teamInbox ?? me.email} hint="Shows Resend's exact reason if the email is refused." />
            </div>
            <Button>Send test email</Button>
          </div>
        </Panel>
      </form>
      <form action={submitSitemapToIndexNow} id="search-engines" className="mt-6 max-w-3xl scroll-mt-24">
        <Panel title="Search engines">
          <p className="mb-4 text-sm text-slate-700">
            New and substantively updated articles, cities, countries and comparisons are sent to Bing and the other IndexNow engines automatically when
            they go live. Use this after a batch change, such as the weekly figure refresh, to send every page in the sitemap at once. Google does not
            use IndexNow: it reads the sitemap, which Search Console should have on file.
          </p>
          <Button>Send all pages to IndexNow</Button>
        </Panel>
      </form>
    </AdminPage>
  );
}
