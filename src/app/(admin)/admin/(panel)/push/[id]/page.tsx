import { notFound } from "next/navigation";
import { AdminPage, Button, Flash, LinkButton, Panel } from "@/components/admin/ui";
import { CampaignStatus, PushForm, type CampaignValues } from "@/components/admin/push-form";
import { LocalTime } from "@/components/admin/local-time";
import { prisma } from "@/lib/db";
import { cancelCampaign, deleteCampaign, duplicateCampaign, saveCampaign } from "../actions";
import { editorData } from "../editor-data";

export const metadata = { title: "Notification" };

const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "–");

export default async function PushCampaignPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const c = await prisma.pushCampaign.findUnique({ where: { id } });
  if (!c) notFound();
  const editable = c.status === "DRAFT" || c.status === "SCHEDULED";
  const target = (c.target ?? {}) as CampaignValues["target"];
  const values: CampaignValues = {
    id: c.id,
    title: c.title,
    body: c.body,
    url: c.url,
    icon: c.icon ?? "",
    image: c.image ?? "",
    buttons: ((c.buttons as CampaignValues["buttons"] | null) ?? []).slice(0, 2),
    target,
    articleId: c.articleId,
    scheduledAt: c.scheduledAt?.toISOString() ?? null,
  };
  const narrowed = [target.countries, target.devices, target.browsers].some((x) => x?.length);
  return (
    <AdminPage
      title={c.title}
      intro={
        <span className="flex flex-wrap items-center gap-2">
          <CampaignStatus status={c.status} />
          {c.source === "daily" && <span className="text-sm">Guide of the day (automatic)</span>}
          {c.status === "SCHEDULED" && c.scheduledAt && <span className="text-sm">Sends on <LocalTime iso={c.scheduledAt.toISOString()} /></span>}
          {c.sentAt && <span className="text-sm">Sent <LocalTime iso={c.sentAt.toISOString()} /></span>}
        </span>
      }
      actions={<LinkButton href="/admin/push/" variant="secondary">All notifications</LinkButton>}
    >
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      {c.status !== "DRAFT" && (
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            ["Audience", c.total.toLocaleString("en-US")],
            ["Sent", c.sent.toLocaleString("en-US")],
            ["Delivered", `${c.delivered.toLocaleString("en-US")} · ${pct(c.delivered, c.sent)}`],
            ["Clicked", `${c.clicked.toLocaleString("en-US")} · ${pct(c.clicked, c.delivered || c.sent)}`],
            ["Failed", c.failed.toLocaleString("en-US")],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-navy-900">{v}</div>
            </div>
          ))}
        </div>
      )}
      {editable ? (
        <PushForm action={saveCampaign} values={values} {...await editorData()} />
      ) : (
        <Panel title="What was sent" className="mb-6">
          <dl className="grid gap-2 text-sm md:grid-cols-[160px_1fr]">
            <dt className="text-slate-500">Message</dt><dd>{c.body}</dd>
            <dt className="text-slate-500">Opens</dt><dd className="break-all">{c.url}</dd>
            {c.image && <><dt className="text-slate-500">Image</dt><dd className="break-all">{c.image}</dd></>}
            {values.buttons.length > 0 && <><dt className="text-slate-500">Buttons</dt><dd>{values.buttons.map((b) => b.title).join(", ")}</dd></>}
            <dt className="text-slate-500">Sent to</dt>
            <dd>{narrowed ? [target.countries?.join(", "), target.devices?.join(", "), target.browsers?.join(", ")].filter(Boolean).join(" · ") : "Everyone"}</dd>
          </dl>
          <p className="mt-3 text-xs text-slate-500">Delivered and clicked come back from subscribers&apos; browsers; some browsers don&apos;t report delivery, so delivered can be lower than it really is.</p>
        </Panel>
      )}
      <form className="mt-6 flex flex-wrap gap-2">
        <input type="hidden" name="id" value={c.id} />
        <Button variant="secondary" formAction={duplicateCampaign}>Copy as new</Button>
        {editable && <Button variant="secondary" formAction={cancelCampaign}>Cancel</Button>}
        {(c.status === "DRAFT" || c.status === "CANCELLED") && <Button variant="danger" formAction={deleteCampaign}>Delete</Button>}
      </form>
    </AdminPage>
  );
}
