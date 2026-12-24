import { buildPlan, parsePlan, planQuery } from "@/lib/move-plan";
import { calendarFile } from "@/lib/plan-calendar";
import { absoluteUrl } from "@/lib/site";
import { checkKey } from "@/lib/signed";

export const dynamic = "force-dynamic";

/** /my-move-plan/calendar/?…&k=…: one reminder per task, for people who asked for their plan by name and email. */
export async function GET(req: Request) {
  const plan = parsePlan(Object.fromEntries(new URL(req.url).searchParams));
  if (!plan?.when) return new Response("Not found", { status: 404 });
  const q = planQuery(plan);
  if (!checkKey(`plan:${q}`, new URL(req.url).searchParams.get("k"))) return Response.redirect(new URL(`/my-move-plan/?${q}#get-plan`, req.url), 302);
  const built = await buildPlan(plan);
  return new Response(calendarFile(built.phases, absoluteUrl(`/my-move-plan/?${q}`)), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="my-move-plan.ics"', "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
