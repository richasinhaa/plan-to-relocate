import { prisma } from "@/lib/db";
import { parseAgent } from "@/lib/push";
import { alertNewSubscriber } from "@/lib/push-admin";
import { validEndpoint } from "@/lib/push-endpoint";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Body = { subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }; path?: string; old?: string; tester?: boolean };

/** A browser allowed notifications (or its subscription was renewed): store it. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Body | null;
  const s = b?.subscription;
  const p256dh = s?.keys?.p256dh;
  const auth = s?.keys?.auth;
  // Real keys: an uncompressed P-256 public key (65 bytes) and a 16-byte auth secret, base64url.
  const bytes = (v: unknown) => (typeof v === "string" && /^[A-Za-z0-9_-]+=*$/.test(v) ? Buffer.from(v, "base64url").length : 0);
  if (!s || !validEndpoint(s.endpoint) || typeof p256dh !== "string" || typeof auth !== "string" || bytes(p256dh) !== 65 || bytes(auth) !== 16) {
    return Response.json({ ok: false }, { status: 400 });
  }
  const ua = req.headers.get("user-agent") ?? "";
  const country = (req.headers.get("cf-ipcountry") ?? "").toUpperCase();
  const language = (req.headers.get("accept-language") ?? "").split(",")[0]?.slice(0, 20) || null;
  const path = typeof b?.path === "string" && b.path.startsWith("/") ? b.path.slice(0, 300) : null;
  // Only a signed-in team member can mark their own browser as a tester.
  let tester = b?.tester === true && !!(await currentUser().catch(() => null));
  const data = {
    p256dh,
    auth,
    ...parseAgent(ua),
    country: /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
    language,
    active: true,
    failures: 0,
    lastSeenAt: new Date(),
    unsubscribedAt: null,
  };
  const before = await prisma.pushSubscriber.findUnique({ where: { endpoint: s.endpoint }, select: { active: true, isTester: true } });
  let renewed = false;
  let since: Date | undefined; // a renewed subscription keeps its original join date
  if (validEndpoint(b?.old) && b.old !== s.endpoint) {
    const old = await prisma.pushSubscriber.findUnique({ where: { endpoint: b.old }, select: { isTester: true, createdAt: true } });
    renewed = !!old;
    since = old?.createdAt;
    tester ||= !!old?.isTester; // the team's own browser stays one when its subscription is renewed
    await prisma.pushSubscriber.updateMany({ where: { endpoint: b.old }, data: { active: false, unsubscribedAt: new Date() } });
  }
  await prisma.pushSubscriber.upsert({
    where: { endpoint: s.endpoint },
    create: { endpoint: s.endpoint, ...data, sourcePath: path, isTester: tester, ...(since ? { createdAt: since } : {}) },
    update: { ...data, ...(tester ? { isTester: true } : {}) },
  });
  // Someone new, or someone who had left and came back; not a daily re-sync, a renewal or the team's own browser.
  if (!before?.active && !renewed && !tester && !before?.isTester) {
    alertNewSubscriber({ country: data.country, device: data.device, browser: data.browser, os: data.os, sourcePath: path });
  }
  return Response.json({ ok: true });
}
