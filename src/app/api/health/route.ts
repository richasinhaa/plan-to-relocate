import { prisma } from "@/lib/db";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { smokeTest } from "@/lib/smoke";

export const dynamic = "force-dynamic";

/** Health check for Railway, plus yes/no set-up checks (never any values). */
export async function GET() {
  const checks = { database: false, tables: false, adminAccount: false, authSecret: Boolean(process.env.AUTH_SECRET) };
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = true;
    checks.adminAccount = (await prisma.user.count({ where: { role: "ADMIN", active: true } })) > 0;
    checks.tables = true;
  } catch {
    // tables missing or database unreachable: reported below
  }
  // Until it passes once after a deploy, also render the key pages (see smoke.ts).
  const smoke = checks.database ? await smokeTest() : { ok: false, checks: [] };
  const ok = checks.database && smoke.ok;
  // Which commit is running and what the start-up import did (counts only, no details).
  const version = (process.env.RAILWAY_GIT_COMMIT_SHA ?? "").slice(0, 7) || null;
  let contentImport: unknown = null;
  try {
    const r = JSON.parse(await readFile(path.join(process.cwd(), ".seed-report.json"), "utf8"));
    contentImport = { at: r.at, ok: r.ok, stage: r.stage, added: r.imported?.articles ?? null, failed: r.imported?.failed?.length ?? null };
  } catch {
    // no report yet
  }
  const byStatus = checks.database
    ? Object.fromEntries((await prisma.article.groupBy({ by: ["status"], _count: true })).map((g) => [g.status, g._count]))
    : null;
  // Pin records by image type: a quick way to see the Pinterest history is intact.
  const pins = checks.database
    ? await prisma.pinterestPin
        .groupBy({ by: ["kind"], _count: { _all: true } })
        .then((rows) => Object.fromEntries(rows.map((r) => [r.kind, r._count._all])))
        .catch(() => null)
    : null;
  return Response.json({ ok, checks, version, contentImport, articles: byStatus, pins, pages: smoke.checks.map(({ path, ok, status }) => ({ path, ok, status })) }, { status: ok ? 200 : 503 });
}
