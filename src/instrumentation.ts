/**
 * Runs once when the server starts. Sends due journey course emails every 15 minutes and publishes scheduled articles every minute. Any failure is logged and
 * never affects the site itself.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  const g = globalThis as { __courseTimer?: ReturnType<typeof setInterval> };
  if (g.__courseTimer) return;
  const run = async () => {
    try {
      const { sendDueCourseEmails } = await import("@/lib/course");
      const n = await sendDueCourseEmails();
      if (n) console.log(`course emails sent: ${n}`);
    } catch (err) {
      console.error("course email run failed", err);
    }
  };
  g.__courseTimer = setInterval(run, 15 * 60_000);
  // Scheduled articles and push notifications (including the guide of the day): checked every minute.
  const publishDue = async () => {
    try {
      const { publishDueArticles } = await import("@/lib/scheduled-publish");
      await publishDueArticles();
    } catch (err) {
      console.error("scheduled publish run failed", err);
    }
    try {
      const { runPushQueue } = await import("@/lib/push");
      await runPushQueue();
    } catch (err) {
      console.error("push run failed", err);
    }
  };
  setInterval(publishDue, 60_000);
  setTimeout(publishDue, 15_000);
  setTimeout(run, 60_000);
  // Have every pin and infographic image ready shortly after a start (production only).
  if (process.env.NODE_ENV === "production")
    setTimeout(async () => {
      try {
        const { warmImages } = await import("@/lib/warm-images");
        await warmImages();
      } catch (err) {
        console.error("image warm-up failed", err);
      }
    }, 20_000);
}
