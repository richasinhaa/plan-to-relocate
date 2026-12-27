import { prisma } from "@/lib/db";
import { pillarInfo } from "@/lib/site";

/**
 * Post-deploy smoke check, run by the health check until it passes once. Railway only moves traffic to a new
 * deployment when its health check answers 200, so a build that can't render the homepage, a guide, a tool or the
 * sitemap never replaces the live site: the old one keeps serving.
 */
type Check = { path: string; ok: boolean; status: number | string };
const g = globalThis as { __smokeOk?: boolean; __smokeRun?: Promise<Check[]> };

export async function smokeTest(): Promise<{ ok: boolean; checks: Check[] }> {
  if (g.__smokeOk) return { ok: true, checks: [] };
  g.__smokeRun ??= run().finally(() => { g.__smokeRun = undefined; });
  const checks = await g.__smokeRun;
  const ok = checks.every((c) => c.ok);
  if (ok) g.__smokeOk = true;
  return { ok, checks };
}

async function run(): Promise<Check[]> {
  const base = `http://127.0.0.1:${process.env.PORT || 3000}`;
  const article = await prisma.article
    .findFirst({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { pillar: true, slug: true } })
    .catch(() => null);
  const paths = ["/", "/tools/", "/tools/take-home-pay-calculator/", "/sitemap.xml", ...(article ? [`/${pillarInfo(article.pillar).slug}/${article.slug}/`] : [])];
  return Promise.all(
    paths.map(async (path): Promise<Check> => {
      try {
        const r = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(60_000), headers: { "user-agent": "ptr-smoke-check" } });
        const body = r.ok ? await r.text() : "";
        // A page that renders an error boundary still answers 200 in some cases, so also look for real content.
        const ok = r.status === 200 && body.length > 500 && (path === "/sitemap.xml" ? body.includes("<urlset") : body.includes("</html>"));
        return { path, ok, status: r.status };
      } catch (e) {
        return { path, ok: false, status: e instanceof Error ? e.name : "error" };
      }
    }),
  );
}
