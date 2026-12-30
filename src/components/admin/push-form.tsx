"use client";

import { useEffect, useState } from "react";
import { ScheduleFields } from "@/components/admin/local-time";

const STATUS_TONE: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SCHEDULED: "bg-violet-50 text-violet-700",
  SENDING: "bg-amber-50 text-amber-700",
  SENT: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-slate-100 text-slate-400",
};

export function CampaignStatus({ status }: { status: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_TONE[status] ?? ""}`}>{status.toLowerCase()}</span>;
}

export type GuideOption = { id: string; title: string; description: string; url: string; image: string | null };
export type Option = { value: string; label: string; count: number };
export type CampaignValues = {
  id?: string;
  title: string;
  body: string;
  url: string;
  icon: string;
  image: string;
  buttons: { title: string; url: string }[];
  target: { countries?: string[]; devices?: string[]; browsers?: string[] };
  articleId: string | null;
  scheduledAt: string | null;
};

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const labelCls = "mb-1 block text-sm font-medium text-slate-700";

function Choices({ name, title, options, chosen }: { name: string; title: string; options: Option[]; chosen?: string[] }) {
  if (!options.length) return null;
  return (
    <fieldset className="text-sm">
      <legend className="mb-1 font-medium text-slate-700">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1">
            <input type="checkbox" name={name} value={o.value} defaultChecked={chosen?.includes(o.value)} />
            {o.label} <span className="text-xs text-slate-400">{o.count}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * The notification editor: text, link, images, up to two buttons and who gets it, with a live preview of how it
 * looks on a computer. Pick a published guide to fill everything in from it.
 */
export function PushForm({
  action,
  values,
  guides,
  images,
  countries,
  devices,
  browsers,
  audience,
  testers,
}: {
  action: (fd: FormData) => Promise<void>;
  values: CampaignValues;
  guides: GuideOption[];
  images: { url: string; alt: string }[];
  countries: Option[];
  devices: Option[];
  browsers: Option[];
  audience: number;
  testers: number;
}) {
  const [v, setV] = useState(values);
  const set = (patch: Partial<CampaignValues>) => setV((x) => ({ ...x, ...patch }));
  const button = (i: number, patch: Partial<{ title: string; url: string }>) => {
    const b = [...v.buttons];
    while (b.length <= i) b.push({ title: "", url: "" });
    b[i] = { ...b[i], ...patch };
    set({ buttons: b });
  };
  const pickGuide = (id: string) => {
    const g = guides.find((x) => x.id === id);
    if (!g) return set({ articleId: null });
    set({ articleId: g.id, title: g.title.slice(0, 80), body: g.description.slice(0, 200), url: g.url, image: g.image ?? "", buttons: [{ title: "Read the guide", url: g.url }] });
  };
  const host = "plantorelocate.com";

  return (
    <form action={action} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <input type="hidden" name="articleId" value={v.articleId ?? ""} />
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <label className={labelCls} htmlFor="guide">Fill in from a guide (optional)</label>
          <select id="guide" className={input} value={v.articleId ?? ""} onChange={(e) => pickGuide(e.target.value)}>
            <option value="">– write your own –</option>
            {guides.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="title">Title <span className="font-normal text-slate-400">({v.title.length}/80, about 50 shows on phones)</span></label>
          <input id="title" name="title" required maxLength={80} className={input} value={v.title} onChange={(e) => set({ title: e.target.value })} />
        </div>
        <div>
          <label className={labelCls} htmlFor="body">Message <span className="font-normal text-slate-400">({v.body.length}/200)</span></label>
          <textarea id="body" name="body" required maxLength={200} rows={3} className={input} value={v.body} onChange={(e) => set({ body: e.target.value })} />
        </div>
        <div>
          <label className={labelCls} htmlFor="url">Opens this page</label>
          <input id="url" name="url" required className={input} placeholder="/relocation/..." value={v.url} onChange={(e) => set({ url: e.target.value })} />
          <p className="mt-1 text-xs text-slate-500">A page on this site (starting with /) or a full https:// link. Our own links get campaign tags for analytics.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="image">Large image (optional)</label>
            <select id="image" name="image" className={input} value={v.image} onChange={(e) => set({ image: e.target.value })}>
              <option value="">– none –</option>
              {v.image && !images.some((m) => m.url === v.image) && <option value={v.image}>{v.image}</option>}
              {images.map((m) => <option key={m.url} value={m.url}>{m.alt.slice(0, 60)}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">Shown by Chrome and Edge on Windows and Android. Safari and Mac show the text only.</p>
          </div>
          <div>
            <label className={labelCls} htmlFor="icon">Icon (optional)</label>
            <input id="icon" name="icon" className={input} placeholder="Site logo" value={v.icon} onChange={(e) => set({ icon: e.target.value })} />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-2 rounded-xl bg-slate-50 p-3">
              <div className="text-sm font-medium text-slate-700">Button {i + 1} (optional)</div>
              <input name={`button${i + 1}Title`} maxLength={30} placeholder="Label" className={input} value={v.buttons[i]?.title ?? ""} onChange={(e) => button(i, { title: e.target.value })} />
              <input name={`button${i + 1}Url`} placeholder="Link" className={input} value={v.buttons[i]?.url ?? ""} onChange={(e) => button(i, { url: e.target.value })} />
            </div>
          ))}
        </div>
        <div className="space-y-3 rounded-xl border border-slate-200 p-4">
          <div className="text-sm font-semibold text-navy-900">Who gets it</div>
          <p className="text-xs text-slate-500">Leave everything unticked to send to all {audience.toLocaleString("en-US")} subscribers. Ticks narrow it down.</p>
          <Choices name="country" title="Countries" options={countries} chosen={v.target.countries} />
          <Choices name="device" title="Devices" options={devices} chosen={v.target.devices} />
          <Choices name="browser" title="Browsers" options={browsers} chosen={v.target.browsers} />
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-slate-100 p-4 xl:sticky xl:top-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Preview</div>
          <div className="overflow-hidden rounded-xl bg-white shadow-md">
            {v.image && <img src={v.image} alt="" className="aspect-[2/1] w-full object-cover" />}
            <div className="flex gap-3 p-3">
              <img src={v.icon || "/android-chrome-192x192.png"} alt="" className="h-10 w-10 shrink-0 rounded" />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900">{v.title || "Title"}</div>
                <div className="line-clamp-3 text-sm text-slate-600">{v.body || "Message"}</div>
                <div className="mt-1 text-xs text-slate-400">{host}</div>
              </div>
            </div>
            {v.buttons.some((b) => b.title) && (
              <div className="flex border-t border-slate-100">
                {v.buttons.filter((b) => b.title).map((b) => (
                  <span key={b.title} className="flex-1 border-r border-slate-100 py-2 text-center text-sm font-medium text-slate-700 last:border-0">{b.title}</span>
                ))}
              </div>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-500">Each browser draws notifications its own way; this is close to Chrome on Windows.</p>

          <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap gap-2">
              <button name="intent" value="send" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700" onClick={(e) => { if (!confirm("Send this notification to your subscribers now?")) e.preventDefault(); }}>
                Send now
              </button>
              <button name="intent" value="test" formNoValidate={false} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50">
                Send test{testers ? ` (${testers})` : ""}
              </button>
              <button name="intent" value="draft" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50">
                Save draft
              </button>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <ScheduleFields current={v.scheduledAt} label="Send on" />
              <button name="intent" value="schedule" className="rounded-lg border border-violet-300 bg-white px-3 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-50">
                {v.scheduledAt ? "Change time" : "Schedule"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

/** The daily push time, shown and typed in the editor's own time zone (stored as a minute of the UTC day). */
export function DailyTimeField({ minute }: { minute: number }) {
  const [value, setValue] = useState("");
  const [tz, setTz] = useState("");
  const [zone, setZone] = useState("");
  useEffect(() => {
    const off = new Date().getTimezoneOffset();
    setTz(String(off));
    const local = (((minute - off) % 1440) + 1440) % 1440;
    setValue(`${String(Math.floor(local / 60)).padStart(2, "0")}:${String(local % 60).padStart(2, "0")}`);
    setZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, [minute]);
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-slate-700">Send it at {zone && <span className="font-normal text-slate-500">({zone} time)</span>}</span>
      <input type="hidden" name="tz" value={tz} />
      <input type="time" name="dailyTime" value={value} onChange={(e) => setValue(e.target.value)} className="w-40 rounded-lg border border-slate-300 bg-white px-3 py-2" />
    </label>
  );
}

/** Subscribes this (admin's) browser and marks it as a tester, so "Send test" reaches it. */
export function TesterButton({ vapidKey }: { vapidKey: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "denied" | "unsupported" | "error">("idle");
  useEffect(() => {
    if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) setState("unsupported");
  }, []);
  const go = async () => {
    setState("busy");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("denied");
      const { subscribeBrowser } = await import("@/components/push-prompt");
      await subscribeBrowser(vapidKey, { tester: true });
      setState("done");
    } catch {
      setState("error");
    }
  };
  const note = {
    idle: "",
    busy: "",
    done: "This browser now gets test notifications and new-subscriber alerts.",
    denied: "Notifications are blocked for this site in this browser. Allow them in the browser's site settings, then try again.",
    unsupported: "This browser can't receive web push notifications.",
    error: "Something went wrong. Reload the page and try again.",
  }[state];
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={go} disabled={state === "busy" || state === "unsupported"} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50 disabled:opacity-50">
        Use this browser for tests and alerts
      </button>
      {note && <span className={`text-sm ${state === "done" ? "text-emerald-700" : "text-slate-600"}`}>{note}</span>}
    </div>
  );
}
