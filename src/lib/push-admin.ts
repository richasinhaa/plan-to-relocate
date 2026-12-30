import { prisma } from "@/lib/db";
import { pushSender } from "@/lib/push";
import { absoluteUrl } from "@/lib/site";

export type NewSubscriber = { country: string | null; device: string; browser: string; os: string; sourcePath: string | null };

const BELL_ICON = "/brand/bell-192.png";
const COUNTRY = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (c: string) => {
  try {
    return COUNTRY.of(c) ?? c;
  } catch {
    return c;
  }
};

/** The alert's wording: one person in detail, or a count when several joined within the same minute. */
export function subscriberNotice(subs: NewSubscriber[], total: number): { title: string; body: string } {
  const all = `${total.toLocaleString("en-US")} subscriber${total === 1 ? "" : "s"} now.`;
  if (subs.length === 1) {
    const s = subs[0];
    const from = s.country ? ` from ${countryName(s.country)}` : "";
    return { title: `New push subscriber${from}`, body: `${s.browser} on ${s.os} (${s.device})${s.sourcePath ? `, on ${s.sourcePath.slice(0, 100)}` : ""}. ${all}` };
  }
  const places = [...new Set(subs.flatMap((s) => (s.country ? [countryName(s.country)] : [])))];
  const from = places.length ? `From ${places.slice(0, 4).join(", ")}${places.length > 4 ? " and more" : ""}. ` : "";
  return { title: `${subs.length} new push subscribers`, body: `${from}${all}` };
}

/** Pushes the alert to the team's own browsers only (the ones set up in Admin → Push → Settings). */
async function sendNotice(subs: NewSubscriber[]) {
  const [total, team] = await Promise.all([
    prisma.pushSubscriber.count({ where: { active: true, isTester: false } }),
    prisma.pushSubscriber.findMany({ where: { active: true, isTester: true }, select: { id: true, endpoint: true, p256dh: true, auth: true } }),
  ]);
  if (!team.length) return;
  const { title, body } = subscriberNotice(subs, total);
  const url = absoluteUrl("/admin/push/");
  const send = await pushSender();
  const payload = JSON.stringify({ title, body, icon: absoluteUrl(BELL_ICON), url });
  await Promise.all(
    team.map(async (t) => {
      try {
        await send(t, payload);
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        // 404/410: that browser turned notifications off or its subscription expired.
        if (code === 404 || code === 410) await prisma.pushSubscriber.updateMany({ where: { id: t.id }, data: { active: false, unsubscribedAt: new Date() } });
        else console.error("subscriber alert not pushed", code ?? "", (err as Error).message?.slice(0, 200));
      }
    }),
  );
}

const GAP_MS = 60_000;
let waiting: NewSubscriber[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function flush() {
  timer = null;
  if (!waiting.length) return;
  const batch = waiting;
  waiting = [];
  timer = setTimeout(flush, GAP_MS);
  void sendNotice(batch).catch((e) => console.error("subscriber alert failed", e));
}

/**
 * Tells the team someone subscribed. The first alert goes straight away; anyone who joins in the next minute
 * is counted in one follow-up alert, so a busy hour can't flood a phone. Never blocks or fails the signup.
 */
export function alertNewSubscriber(s: NewSubscriber) {
  waiting.push(s);
  if (!timer) flush();
}

/** Subscribers who joined since this admin last opened Admin → Push (the number on the bell icon). */
export async function newSubscriberCount(userId: string): Promise<number> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { pushSeenAt: true } });
  return u ? prisma.pushSubscriber.count({ where: { active: true, isTester: false, createdAt: { gt: u.pushSeenAt } } }) : 0;
}
