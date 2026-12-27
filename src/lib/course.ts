import { getCluster, clusterArticles } from "@/lib/clusters";
import { stageHelp } from "@/lib/journey-help";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/site";
import { sendEmail } from "@/lib/email";
import { courseEmail, followUpEmail } from "@/lib/email-templates";
import { followDelay, followSteps, parseFollowKey } from "@/lib/follow-up";

const WEEK = 7 * 86_400_000;

/** A journey's steps as the course sends them: published guides only, empty steps skipped. */
export async function courseSteps(slug: string) {
  const c = getCluster(slug);
  if (!c) return null;
  const stages = await clusterArticles(c);
  const steps = await Promise.all(
    stages.map(async (s) => ({
      name: s.name,
      guides: [...s.articles, ...s.general].slice(0, 8).map((a) => ({ title: a.title, url: a.href })),
      help: (await stageHelp(c, c.stages.find((x) => x.name === s.name)?.help)).map((h) => ({ title: h.label, url: h.href })),
    })),
  );
  return { c, steps };
}

/** Sends the next email of one enrollment and moves it on a week; marks it finished after the last step. */
export async function sendNext(e: { id: string; email: string; journey: string; sent: number }): Promise<boolean> {
  if (e.journey.startsWith("fu:")) return sendFollowUp(e);
  const course = await courseSteps(e.journey);
  if (!course || e.sent >= course.steps.length) {
    await prisma.courseEnrollment.update({ where: { id: e.id }, data: { active: false, finishedAt: new Date() } });
    return false;
  }
  const step = course.steps[e.sent];
  const ok = await sendEmail(
    courseEmail(
      e.email,
      { name: course.c.name, url: absoluteUrl(`/guides/${course.c.slug}/`) },
      { n: e.sent + 1, of: course.steps.length, ...step },
      course.steps[e.sent + 1]?.name ?? null,
    ),
  );
  const last = e.sent + 1 >= course.steps.length;
  await prisma.courseEnrollment.update({
    where: { id: e.id },
    data: ok
      ? { sent: e.sent + 1, nextSendAt: new Date(Date.now() + WEEK), lastError: null, ...(last ? { active: false, finishedAt: new Date() } : {}) }
      : { nextSendAt: new Date(Date.now() + 6 * 3600_000), lastError: "Email not sent (see Admin → Settings → Email)" },
  });
  return ok;
}

/** Sends the next email of a quiz or visa follow-up series, the person's first name taken from their latest lead. */
async function sendFollowUp(e: { id: string; email: string; journey: string; sent: number }): Promise<boolean> {
  const f = parseFollowKey(e.journey);
  const steps = f ? followSteps(f.kind, f.countries) : [];
  if (e.sent >= steps.length) {
    await prisma.courseEnrollment.update({ where: { id: e.id }, data: { active: false, finishedAt: new Date() } });
    return false;
  }
  const lead = await prisma.lead.findFirst({ where: { email: e.email, name: { not: null } }, orderBy: { createdAt: "desc" }, select: { name: true } });
  const ok = await sendEmail(followUpEmail(e.email, lead?.name ?? null, steps[e.sent]));
  const last = e.sent + 1 >= steps.length;
  await prisma.courseEnrollment.update({
    where: { id: e.id },
    data: ok
      ? { sent: e.sent + 1, nextSendAt: new Date(Date.now() + followDelay(e.sent + 1)), lastError: null, ...(last ? { active: false, finishedAt: new Date() } : {}) }
      : { nextSendAt: new Date(Date.now() + 6 * 3600_000), lastError: "Email not sent (see Admin → Settings → Email)" },
  });
  return ok;
}

/**
 * Sends every course email that is due. Each row is claimed first (its next send moved an hour on), so two servers
 * running this at once never send the same email twice.
 */
export async function sendDueCourseEmails(limit = 50) {
  const due = await prisma.courseEnrollment.findMany({ where: { active: true, nextSendAt: { lte: new Date() } }, take: limit, orderBy: { nextSendAt: "asc" } });
  let sent = 0;
  for (const e of due) {
    const claim = await prisma.courseEnrollment.updateMany({ where: { id: e.id, active: true, nextSendAt: e.nextSendAt }, data: { nextSendAt: new Date(Date.now() + 3600_000) } });
    if (!claim.count) continue;
    try {
      if (await sendNext(e)) sent++;
    } catch (err) {
      console.error("course email failed", e.id, err);
    }
  }
  return sent;
}
