import { pushConfig } from "@/lib/push";

export const dynamic = "force-dynamic";

/** What the opt-in prompt needs: the public VAPID key and the prompt's wording. */
export async function GET() {
  try {
    const c = await pushConfig();
    return Response.json(
      { key: c.vapidPublic, prompt: c.promptEnabled, delay: c.promptDelaySec, title: c.promptTitle, text: c.promptText, allow: c.allowText, later: c.laterText, laterDays: c.laterDays },
      { headers: { "Cache-Control": "public, max-age=300" } },
    );
  } catch (err) {
    console.error("push config failed", err);
    return Response.json({ prompt: false }, { status: 503 });
  }
}
