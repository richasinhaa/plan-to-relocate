"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, str } from "@/lib/admin";
import { newToken, pushConfig, runPushQueue, targetWhere, type PushButton, type PushTarget } from "@/lib/push";

function back(path: string, kind: "ok" | "error", msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);
}

const okUrl = (u: string) => {
  if (u.startsWith("/") && !u.startsWith("//")) return true;
  try {
    return new URL(u).protocol === "https:";
  } catch {
    return false;
  }
};

/** Kicks the sender straight away (the minute loop would also pick it up). Never blocks the request. */
const kick = () => void runPushQueue().catch((e) => console.error("push run failed", e));

/** Parses the campaign form (shared by new and edit). */
function readForm(fd: FormData, path: string) {
  const title = str(fd, "title");
  const body = str(fd, "body");
  const url = str(fd, "url");
  const icon = str(fd, "icon") || null;
  const image = str(fd, "image") || null;
  if (!title || title.length > 80) back(path, "error", "Add a title (up to 80 characters).");
  if (!body || body.length > 200) back(path, "error", "Add a message (up to 200 characters).");
  if (!okUrl(url)) back(path, "error", "The link must be a page on this site (starting with /) or an https:// address.");
  for (const u of [icon, image]) if (u && !okUrl(u)) back(path, "error", "Images must be on this site or an https:// address.");
  const buttons: PushButton[] = [];
  for (const i of [1, 2]) {
    const t = str(fd, `button${i}Title`);
    const u = str(fd, `button${i}Url`);
    if (!t && !u) continue;
    if (!t || t.length > 30 || !okUrl(u)) back(path, "error", `Button ${i} needs a label (up to 30 characters) and a valid link.`);
    buttons.push({ title: t, url: u });
  }
  const list = (k: string) => fd.getAll(k).map(String).filter(Boolean);
  const target: PushTarget = { countries: list("country"), devices: list("device"), browsers: list("browser") };
  return { title, body, url, icon, image, buttons, target, articleId: str(fd, "articleId") || null };
}

/** The schedule picker sends the browser's local time and its UTC offset (see ScheduleFields). */
function readWhen(fd: FormData, path: string): Date {
  const m = str(fd, "when").match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  const tz = Number(str(fd, "tz"));
  if (!m || !str(fd, "tz") || !Number.isFinite(tz)) back(path, "error", "Pick a date and time to send.");
  const at = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + tz * 60_000);
  if (at.getTime() < Date.now() + 60_000) back(path, "error", "Pick a time at least a minute from now.");
  return at;
}

export async function saveCampaign(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  const path = id ? `/admin/push/${id}/` : "/admin/push/new/";
  const intent = str(fd, "intent") || "draft";
  const f = readForm(fd, path);
  if (id) {
    const c = await prisma.pushCampaign.findUnique({ where: { id } });
    if (!c || !["DRAFT", "SCHEDULED"].includes(c.status)) back("/admin/push/", "error", "That notification has already gone out and can't be edited.");
  }

  if (intent === "test") {
    const testers = await prisma.pushSubscriber.count({ where: targetWhere(null, true) });
    if (!testers) back(path, "error", "No test browser yet. Open Push → Settings and click “Use this browser for tests and alerts” first.");
    await prisma.pushCampaign.create({ data: { ...f, target: {}, status: "SCHEDULED", scheduledAt: new Date(), source: "test", token: newToken(), createdById: user.id } });
    kick();
    back(path, "ok", `Test sent to ${testers} test browser${testers === 1 ? "" : "s"}. It arrives within a minute.`);
  }

  const status = intent === "send" ? "SCHEDULED" : intent === "schedule" ? "SCHEDULED" : "DRAFT";
  const scheduledAt = intent === "send" ? new Date() : intent === "schedule" ? readWhen(fd, path) : null;
  const data = { ...f, status, scheduledAt };
  const saved = id
    ? await prisma.pushCampaign.update({ where: { id }, data })
    : await prisma.pushCampaign.create({ data: { ...data, token: newToken(), createdById: user.id } });
  await audit(user.id, `push.${intent}`, "PushCampaign", saved.id);
  if (intent === "send") {
    kick();
    back(`/admin/push/${saved.id}/`, "ok", "Sending now. Counts update as browsers receive it.");
  }
  back(`/admin/push/${saved.id}/`, "ok", intent === "schedule" ? "Scheduled." : "Saved as a draft.");
}

export async function cancelCampaign(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  const r = await prisma.pushCampaign.updateMany({ where: { id, status: { in: ["DRAFT", "SCHEDULED"] } }, data: { status: "CANCELLED" } });
  await audit(user.id, "push.cancel", "PushCampaign", id);
  back(`/admin/push/${id}/`, r.count ? "ok" : "error", r.count ? "Cancelled. Nothing was sent." : "It is already sending or sent.");
}

export async function duplicateCampaign(fd: FormData) {
  const user = await requireUser(can.publish);
  const c = await prisma.pushCampaign.findUnique({ where: { id: str(fd, "id") } });
  if (!c) back("/admin/push/", "error", "Not found");
  const copy = await prisma.pushCampaign.create({
    data: { title: c.title, body: c.body, url: c.url, icon: c.icon, image: c.image, buttons: c.buttons ?? undefined, target: c.target ?? undefined, articleId: c.articleId, token: newToken(), createdById: user.id },
  });
  back(`/admin/push/${copy.id}/`, "ok", "Copied as a new draft.");
}

export async function deleteCampaign(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  await prisma.pushCampaign.deleteMany({ where: { id, status: { in: ["DRAFT", "CANCELLED"] } } });
  await audit(user.id, "push.delete", "PushCampaign", id);
  back("/admin/push/", "ok", "Deleted.");
}

export async function savePushSettings(fd: FormData) {
  const user = await requireUser(can.publish);
  await pushConfig();
  const n = (k: string, min: number, max: number, dflt: number) => {
    const v = Math.round(Number(str(fd, k)));
    return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : dflt;
  };
  const time = str(fd, "dailyTime").match(/^(\d{2}):(\d{2})$/);
  const tz = Number(str(fd, "tz"));
  // The time is typed in the editor's own time zone; it is kept as a minute of the UTC day.
  const dailyAtMinute = time && Number.isFinite(tz) && str(fd, "tz") ? (((+time[1] * 60 + +time[2] + tz) % 1440) + 1440) % 1440 : undefined;
  const text = (k: string, max: number) => str(fd, k).slice(0, max);
  await prisma.pushConfig.update({
    where: { id: "singleton" },
    data: {
      promptEnabled: fd.get("promptEnabled") === "on",
      promptDelaySec: n("promptDelaySec", 0, 300, 10),
      laterDays: n("laterDays", 1, 60, 3),
      ...(text("promptTitle", 80) ? { promptTitle: text("promptTitle", 80) } : {}),
      ...(text("promptText", 200) ? { promptText: text("promptText", 200) } : {}),
      ...(text("allowText", 20) ? { allowText: text("allowText", 20) } : {}),
      ...(text("laterText", 20) ? { laterText: text("laterText", 20) } : {}),
      dailyAuto: fd.get("dailyAuto") === "on",
      ...(dailyAtMinute !== undefined ? { dailyAtMinute } : {}),
    },
  });
  await audit(user.id, "push.settings", "PushConfig", "singleton");
  back("/admin/push/settings/", "ok", "Settings saved.");
}
