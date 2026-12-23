/**
 * Runs once when the server starts. Sends due journey course emails every 15 minutes. Any failure is logged and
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
  setTimeout(run, 60_000);
}
