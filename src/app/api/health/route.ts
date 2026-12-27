import { prisma } from "@/lib/db";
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
  return Response.json({ ok, checks, pages: smoke.checks.map(({ path, ok, status }) => ({ path, ok, status })) }, { status: ok ? 200 : 503 });
}
