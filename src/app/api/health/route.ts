import { prisma } from "@/lib/db";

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
  return Response.json({ ok: checks.database, checks }, { status: checks.database ? 200 : 503 });
}
