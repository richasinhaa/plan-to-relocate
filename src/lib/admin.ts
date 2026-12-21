import { prisma } from "@/lib/db";

export function str(fd: FormData, k: string): string {
  return String(fd.get(k) ?? "").trim();
}
export function optStr(fd: FormData, k: string): string | null {
  const v = str(fd, k);
  return v === "" ? null : v;
}
export function bool(fd: FormData, k: string): boolean {
  return fd.get(k) === "on" || fd.get(k) === "true";
}
export function json<T>(fd: FormData, k: string, fallback: T): T {
  try {
    const v = str(fd, k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function date(fd: FormData, k: string): Date | null {
  const v = str(fd, k);
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function audit(userId: string, action: string, entityType: string, entityId: string, diff?: unknown) {
  await prisma.auditLog.create({ data: { userId, action, entityType, entityId, diff: diff === undefined ? undefined : (diff as object) } }).catch(() => {});
}

/** Months to add for each page type's default review date (Phase 3 §9.2). */
export function reviewByFrom(now: Date, months: number): Date {
  const d = new Date(now);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

/** Internal links in Markdown: [text](/path/). */
export function countInternalLinks(markdown: string): number {
  return (markdown.match(/\]\(\/[^)\s]*\)/g) ?? []).length;
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
