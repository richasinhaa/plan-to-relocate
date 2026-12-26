import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const WHERE: Record<string, Prisma.LeadWhereInput> = {
  new: { kind: "MOVE_HELP", status: "NEW" },
  requests: { kind: "MOVE_HELP", status: { not: "SPAM" } },
  chat: { kind: "CHAT", status: { not: "SPAM" } },
  downloads: { kind: "DOWNLOAD", status: { not: "SPAM" } },
  results: { kind: "RESULTS", status: { not: "SPAM" } },
  plans: { kind: "PLAN", status: { not: "SPAM" } },
  courses: { kind: "COURSE", status: { not: "SPAM" } },
  quiz: { kind: "QUIZ", status: { not: "SPAM" } },
  visa: { kind: "VISA", status: { not: "SPAM" } },
  accounts: { kind: "ACCOUNT", status: { not: "SPAM" } },
  shareable: { kind: "MOVE_HELP", shareConsent: true, status: { notIn: ["SPAM", "CLOSED"] } },
  updates: { updatesConsent: true, status: { not: "SPAM" } },
  spam: { status: "SPAM" },
};
const COLS = ["createdAt", "kind", "status", "name", "email", "phone", "fromCountry", "toCountry", "toCity", "moveWindow", "household", "services", "notes", "shareConsent", "updatesConsent", "referredTo", "adminNote", "sourcePath", "chatConversationId", "magnet", "emailedAt"] as const;

function cell(v: unknown): string {
  const s = v instanceof Date ? v.toISOString() : Array.isArray(v) ? v.join("; ") : v == null ? "" : String(v);
  // Quote, and stop spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || !can.publish(user.role)) return new Response("Not allowed", { status: 403 });
  const tab = new URL(req.url).searchParams.get("tab") ?? "requests";
  const rows = await prisma.lead.findMany({ where: WHERE[tab] ?? WHERE.requests, orderBy: { createdAt: "desc" } });
  const csv = [COLS.join(","), ...rows.map((r) => COLS.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new Response("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="plantorelocate-leads-${tab}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
