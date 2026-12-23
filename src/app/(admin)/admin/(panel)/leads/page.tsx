import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { AdminPage, Button, Flash, Panel } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { LEAD_SERVICES } from "@/lib/lead-options";
import { leadDestinations } from "@/lib/leads";
import { deleteLead, updateLead } from "./actions";

const TABS: { key: string; label: string; where: Prisma.LeadWhereInput }[] = [
  { key: "new", label: "New requests", where: { kind: "MOVE_HELP", status: "NEW" } },
  { key: "requests", label: "All requests", where: { kind: "MOVE_HELP", status: { not: "SPAM" } } },
  { key: "chat", label: "From Romi", where: { kind: "CHAT", status: { not: "SPAM" } } },
  { key: "shareable", label: "Can share with providers", where: { kind: "MOVE_HELP", shareConsent: true, status: { notIn: ["SPAM", "CLOSED"] } } },
  { key: "updates", label: "Email list", where: { updatesConsent: true, status: { not: "SPAM" } } },
  { key: "spam", label: "Spam", where: { status: "SPAM" } },
];
const STATUS_OPTIONS = ["NEW", "CONTACTED", "REFERRED", "CLOSED", "SPAM"];
const svcLabel = (k: string) => LEAD_SERVICES.find((s) => s.key === k)?.label ?? k;

export default async function Leads({ searchParams }: { searchParams: Promise<{ tab?: string; ok?: string }> }) {
  await requireUser(can.publish);
  const { tab: tabKey, ok } = await searchParams;
  const tab = TABS.find((t) => t.key === tabKey) ?? TABS[0];
  const [list, counts, destinations] = await Promise.all([
    prisma.lead.findMany({ where: tab.where, orderBy: { createdAt: "desc" }, take: 300 }),
    Promise.all(TABS.map((t) => prisma.lead.count({ where: t.where }))),
    leadDestinations(),
  ]);
  const dest = (slug: string | null) => (slug === "other" ? "Somewhere else" : destinations.find((d) => d.slug === slug)?.name ?? slug ?? "—");

  return (
    <AdminPage
      title="Leads"
      intro="Requests from “Get help with your move” forms, Romi chat email requests and email sign-ups. Reply from your own email. Only pass a request to a provider when “may share” is ticked, and only to providers you have checked. Delete requests after two years (privacy policy)."
      actions={<a href={`/admin/leads-export/?tab=${tab.key}`} className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50">Export CSV</a>}
    >
      <Flash message={ok} />
      <nav className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t, i) => (
          <Link key={t.key} href={`/admin/leads/?tab=${t.key}`} className={`rounded-full px-4 py-2 text-sm font-medium ${t.key === tab.key ? "bg-navy-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
            {t.label} <span className="opacity-70">({counts[i]})</span>
          </Link>
        ))}
      </nav>
      {list.length === 0 && <Panel><p className="text-slate-600">Nothing here yet.</p></Panel>}
      <div className="grid gap-4">
        {list.map((l) => (
          <Panel key={l.id} className={l.status === "NEW" && l.kind !== "UPDATES" ? "border-l-4 border-l-orange-500" : ""}>
            <div id={l.id} className="flex flex-wrap items-start justify-between gap-3 scroll-mt-24">
              <div>
                <div className="font-semibold text-slate-900">
                  {l.name ?? "Email sign-up"} <span className="font-normal text-slate-500">· {l.kind === "MOVE_HELP" ? "Help request" : l.kind === "CHAT" ? "Romi request" : "Updates"} · {l.status.toLowerCase()}</span>
                </div>
                <a href={`mailto:${l.email}?subject=${encodeURIComponent("Your move – PlanToRelocate")}`} className="text-sm text-navy-700 underline">{l.email}</a>
                {l.phone && <span className="ml-3 text-sm text-slate-600">{l.phone}</span>}
                <div className="text-xs text-slate-500">
                  {l.createdAt.toLocaleString("en-GB", { timeZone: "UTC" })} UTC{l.sourcePath ? <> · from <span className="break-all">{l.sourcePath}</span></> : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                {l.shareConsent && <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">May share with providers</span>}
                {l.updatesConsent && <span className="rounded-full bg-sky-50 px-2 py-1 text-sky-800">Wants email updates</span>}
              </div>
            </div>
            {l.kind === "MOVE_HELP" && (
              <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <div><dt className="inline text-slate-500">Route: </dt><dd className="inline">{l.fromCountry ?? "?"} → {dest(l.toCountry)}{l.toCity ? ` (${l.toCity})` : ""}</dd></div>
                <div><dt className="inline text-slate-500">When: </dt><dd className="inline">{l.moveWindow ?? "—"}</dd></div>
                <div><dt className="inline text-slate-500">Who: </dt><dd className="inline">{l.household ?? "—"}</dd></div>
                <div><dt className="inline text-slate-500">Needs: </dt><dd className="inline">{l.services.length ? l.services.map(svcLabel).join(", ") : "—"}</dd></div>
              </dl>
            )}
            {l.kind === "CHAT" && (
              <p className="mt-2 text-sm text-slate-700">
                📬 Asked Romi for more on <strong>{l.toCity}</strong> by email.
                {l.chatConversationId && <> <Link href={`/admin/chats/${l.chatConversationId}/`} className="text-navy-700 underline">Read the chat</Link></>}
              </p>
            )}
            {l.kind === "UPDATES" && l.toCountry && <p className="mt-2 text-sm text-slate-600">Interested in: {dest(l.toCountry)}</p>}
            {l.notes && <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-slate-50 p-3 text-sm text-slate-800">{l.notes}</p>}
            <form action={updateLead} className="mt-4 grid gap-3 sm:grid-cols-[10rem_1fr_1fr_auto] sm:items-end">
              <input type="hidden" name="id" value={l.id} />
              <input type="hidden" name="tab" value={tab.key} />
              <label className="text-xs font-medium text-slate-600">Status
                <select name="status" defaultValue={l.status} className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.toLowerCase()}</option>)}
                </select>
              </label>
              <label className="text-xs font-medium text-slate-600">Referred to
                <input name="referredTo" defaultValue={l.referredTo ?? ""} maxLength={300} placeholder="Provider names" className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-medium text-slate-600">Private note
                <input name="adminNote" defaultValue={l.adminNote ?? ""} maxLength={2000} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              </label>
              <Button variant="secondary">Save</Button>
            </form>
            <form action={deleteLead} className="mt-2 text-right">
              <input type="hidden" name="id" value={l.id} />
              <input type="hidden" name="tab" value={tab.key} />
              <Button variant="danger">Delete</Button>
            </form>
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
