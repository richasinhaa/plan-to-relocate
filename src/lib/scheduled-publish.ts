import { prisma } from "@/lib/db";
import { publishArticle } from "@/lib/publish";

/**
 * Publishes every article whose scheduled time has come (run every minute from src/instrumentation.ts).
 * Each article is claimed first by clearing its schedule in one update, so two servers running at once
 * (during a deploy) never publish it twice. If the publish checks fail at that moment (say the image was
 * removed after scheduling), the article stays a draft and the reason is shown in the admin.
 */
export async function publishDueArticles(): Promise<number> {
  const now = new Date();
  const due = await prisma.article.findMany({
    where: { scheduledAt: { lte: now }, status: { notIn: ["PUBLISHED", "ARCHIVED"] } },
    select: { id: true, scheduledAt: true, scheduledById: true, title: true },
    orderBy: { scheduledAt: "asc" },
    take: 20,
  });
  let published = 0;
  for (const a of due) {
    const claimed = await prisma.article.updateMany({ where: { id: a.id, scheduledAt: a.scheduledAt }, data: { scheduledAt: null } });
    if (claimed.count !== 1) continue;
    const userId = a.scheduledById ?? (await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } }))?.id;
    if (!userId) continue;
    try {
      const r = await publishArticle(a.id, userId, "article.publish-scheduled");
      if (r.ok) {
        published++;
        console.log(`scheduled publish: ${a.title}`);
      } else {
        const when = a.scheduledAt!.toISOString();
        await prisma.article.update({ where: { id: a.id }, data: { scheduledById: null, scheduleError: `${when}|Not published at its scheduled time. Before publishing, add: ${r.problems.join(", ")}.` } });
      }
    } catch (err) {
      // Put the schedule back so the next run tries again.
      await prisma.article.update({ where: { id: a.id }, data: { scheduledAt: a.scheduledAt } }).catch(() => {});
      console.error("scheduled publish failed", a.id, err);
    }
  }
  return published;
}
