import { randomBytes } from "node:crypto";
import type { Prisma, PushCampaign, PushConfig } from "@prisma/client";
import { prisma } from "@/lib/db";
import { absoluteUrl, pillarInfo } from "@/lib/site";

/**
 * Web push notifications: the site's own sender (no outside push service account needed).
 * Browsers subscribe through /push-sw.js and /api/push/subscribe; campaigns are written in Admin → Push and sent
 * from here in batches. A send records how far it got (cursor), so a restart or deploy carries on where it stopped
 * instead of sending twice. Delivery, click and close counts come back from the service worker (/api/push/event).
 */

export type PushButton = { title: string; url: string };
export type PushTarget = { countries?: string[]; devices?: string[]; browsers?: string[] };

/** web-push is a CommonJS package: depending on the bundler its functions sit on the module or on .default. */
async function webPush() {
  const m = (await import("web-push")) as unknown as typeof import("web-push") & { default?: typeof import("web-push") };
  return m.default ?? m;
}

export const DEFAULT_ICON = "/android-chrome-192x192.png";
const BATCH = 200;
const PARALLEL = 20;

/** Settings, with the VAPID keys made the first time they are needed. */
export async function pushConfig(): Promise<PushConfig> {
  const have = await prisma.pushConfig.findUnique({ where: { id: "singleton" } });
  if (have) return have;
  const webpush = await webPush();
  const keys = webpush.generateVAPIDKeys();
  await prisma.pushConfig
    .create({ data: { id: "singleton", vapidPublic: keys.publicKey, vapidPrivate: keys.privateKey } })
    .catch(() => null); // another server made them at the same moment: use theirs
  return (await prisma.pushConfig.findUnique({ where: { id: "singleton" } }))!;
}

/** Returns a function that sends one encrypted push to one browser. It throws (with .statusCode) if the push service refuses it. */
export async function pushSender() {
  const cfg = await pushConfig();
  const webpush = await webPush();
  // Push services require an https: (or mailto:) contact; the site's address is http only on a developer's machine.
  const home = absoluteUrl("/");
  const vapid = { subject: home.startsWith("https://") ? home : "https://www.plantorelocate.com/", publicKey: cfg.vapidPublic, privateKey: cfg.vapidPrivate };
  return (s: { endpoint: string; p256dh: string; auth: string }, payload: string) =>
    webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
      vapidDetails: vapid,
      TTL: 24 * 3600,
      urgency: "normal",
      timeout: 15_000,
    });
}

export const newToken = () => randomBytes(9).toString("base64url");

/** Which subscribers a campaign goes to. */
export function targetWhere(target: PushTarget | null | undefined, testOnly = false): Prisma.PushSubscriberWhereInput {
  const t = target ?? {};
  return {
    active: true,
    ...(testOnly ? { isTester: true } : {}),
    ...(t.countries?.length ? { country: { in: t.countries } } : {}),
    ...(t.devices?.length ? { device: { in: t.devices } } : {}),
    ...(t.browsers?.length ? { browser: { in: t.browsers } } : {}),
  };
}

/** Adds campaign tags to links on our own site, so visits from a push show up in analytics. */
export function trackedUrl(url: string, campaignId: string): string {
  try {
    const u = new URL(url, absoluteUrl("/"));
    if (u.origin !== new URL(absoluteUrl("/")).origin) return u.toString();
    u.searchParams.set("utm_source", "push");
    u.searchParams.set("utm_medium", "web_push");
    u.searchParams.set("utm_campaign", campaignId);
    return u.toString();
  } catch {
    return absoluteUrl("/");
  }
}

const abs = (u: string | null | undefined) => (u ? (u.startsWith("http") ? u : absoluteUrl(u)) : undefined);

function payloadFor(c: PushCampaign) {
  const buttons = ((c.buttons as PushButton[] | null) ?? []).slice(0, 2);
  return JSON.stringify({
    title: c.title,
    body: c.body,
    icon: abs(c.icon) ?? abs(DEFAULT_ICON),
    image: abs(c.image),
    url: trackedUrl(c.url, c.id),
    buttons: buttons.map((b) => ({ title: b.title, url: trackedUrl(b.url, c.id) })),
    c: c.id,
    k: c.token,
  });
}

let sending = false;

/**
 * Sends one campaign, batch by batch. Returns when it is finished (or another server took it over).
 * Called from the minute loop, never from a page request, so a slow send can't hold up the site.
 */
async function runCampaign(id: string) {
  const send = await pushSender();
  let c = await prisma.pushCampaign.findUnique({ where: { id } });
  if (!c) return;
  const where = targetWhere(c.target as PushTarget | null, c.source === "test");
  if (!c.startedAt) {
    const total = await prisma.pushSubscriber.count({ where });
    c = await prisma.pushCampaign.update({ where: { id }, data: { startedAt: new Date(), total } });
  }
  const payload = payloadFor(c);
  let cursor = c.cursor;
  for (;;) {
    const subs = await prisma.pushSubscriber.findMany({
      where: { ...where, ...(cursor ? { id: { gt: cursor } } : {}) },
      orderBy: { id: "asc" },
      take: BATCH,
      select: { id: true, endpoint: true, p256dh: true, auth: true },
    });
    if (!subs.length) break;
    let sent = 0;
    let failed = 0;
    const gone: string[] = [];
    const flaky: string[] = [];
    for (let i = 0; i < subs.length; i += PARALLEL) {
      await Promise.all(
        subs.slice(i, i + PARALLEL).map(async (s) => {
          try {
            await send(s, payload);
            sent++;
          } catch (err) {
            failed++;
            const code = (err as { statusCode?: number }).statusCode;
            // 404/410: the browser unsubscribed or the subscription expired.
            if (code === 404 || code === 410) gone.push(s.id);
            else {
              flaky.push(s.id);
              if (flaky.length <= 3) console.error("push send error", code ?? "", (err as Error).message?.slice(0, 200));
            }
          }
        }),
      );
    }
    cursor = subs[subs.length - 1].id;
    await prisma.$transaction([
      prisma.pushCampaign.update({ where: { id }, data: { cursor, sent: { increment: sent }, failed: { increment: failed } } }),
      ...(gone.length ? [prisma.pushSubscriber.updateMany({ where: { id: { in: gone } }, data: { active: false, unsubscribedAt: new Date() } })] : []),
      ...(flaky.length ? [prisma.pushSubscriber.updateMany({ where: { id: { in: flaky } }, data: { failures: { increment: 1 } } })] : []),
    ]);
    // A subscription that has failed 10 sends in a row is dead.
    if (flaky.length) await prisma.pushSubscriber.updateMany({ where: { id: { in: flaky }, failures: { gte: 10 } }, data: { active: false, unsubscribedAt: new Date() } });
    if (subs.length < BATCH) break;
  }
  await prisma.pushCampaign.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
}

/**
 * The guide of the day: once a day at the chosen time, the newest published guide that has not been pushed
 * before (published in the last 14 days) goes to everyone. Days with no new guide send nothing.
 */
async function queueDailyGuide(cfg: PushConfig) {
  if (!cfg.dailyAuto) return;
  const now = new Date();
  const slot = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + cfg.dailyAtMinute * 60_000);
  if (now < slot || now.getTime() - slot.getTime() > 6 * 3600_000) return; // only in the 6 hours after the slot
  const dayStart = new Date(slot.getTime() - 12 * 3600_000);
  if (await prisma.pushCampaign.count({ where: { source: "daily", createdAt: { gte: dayStart } } })) return;
  const pushed = (await prisma.pushCampaign.findMany({ where: { articleId: { not: null }, status: { not: "CANCELLED" } }, select: { articleId: true } })).map((c) => c.articleId!);
  const a = await prisma.article.findFirst({
    where: { status: "PUBLISHED", publishedAt: { gte: new Date(now.getTime() - 14 * 86_400_000) }, id: { notIn: pushed } },
    orderBy: { publishedAt: "desc" },
    include: { featuredImage: { select: { url: true } } },
  });
  if (!a) return;
  await prisma.pushCampaign.create({
    data: {
      title: a.title.length > 70 ? `${a.title.slice(0, 67).trimEnd()}…` : a.title,
      body: (a.metaDescription ?? "A new guide is up on PlanToRelocate.").slice(0, 150),
      url: `/${pillarInfo(a.pillar).slug}/${a.slug}/`,
      image: a.featuredImage?.url ?? null,
      buttons: [{ title: "Read the guide", url: `/${pillarInfo(a.pillar).slug}/${a.slug}/` }],
      status: "SCHEDULED",
      scheduledAt: now,
      source: "daily",
      articleId: a.id,
      token: newToken(),
    },
  });
}

/** Runs every minute: queues the guide of the day, then sends anything due (and finishes sends cut off by a restart). */
export async function runPushQueue() {
  if (sending) return;
  sending = true;
  try {
    const cfg = await prisma.pushConfig.findUnique({ where: { id: "singleton" } });
    if (!cfg) return; // nobody has opened push yet
    await queueDailyGuide(cfg).catch((e) => console.error("daily push failed", e));
    const now = new Date();
    for (;;) {
      const next = await prisma.pushCampaign.findFirst({
        where: {
          OR: [
            { status: "SCHEDULED", scheduledAt: { lte: now } },
            // A send that stopped moving for 3 minutes (the server restarted mid-send).
            { status: "SENDING", updatedAt: { lt: new Date(Date.now() - 3 * 60_000) } },
          ],
        },
        orderBy: { scheduledAt: "asc" },
      });
      if (!next) break;
      // Claim it, so a second server running during a deploy doesn't send it too.
      const claimed = await prisma.pushCampaign.updateMany({ where: { id: next.id, status: next.status, updatedAt: next.updatedAt }, data: { status: "SENDING" } });
      if (claimed.count !== 1) continue;
      try {
        await runCampaign(next.id);
        console.log(`push sent: ${next.title}`);
      } catch (err) {
        console.error("push send failed", next.id, err);
        break; // try again on the next run
      }
    }
  } finally {
    sending = false;
  }
}

/** Device, browser and system from the user agent (rough, for reports and targeting). */
export function parseAgent(ua: string) {
  const device = /iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "mobile" : "desktop";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Other";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "Other";
  return { device, browser, os };
}
