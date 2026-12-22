"use server";

import { prisma } from "@/lib/db";
import { ensureVisitorHash, ipHash } from "@/lib/visitor";
import { CAPTCHA_FAILED, captchaOk } from "@/lib/captcha";

export type LikeResult = { liked: boolean; count: number };

async function publishedArticle(id: string) {
  const a = await prisma.article.findUnique({ where: { id }, select: { id: true, status: true } });
  return a?.status === "PUBLISHED" ? a : null;
}

export async function toggleLike(articleId: string): Promise<LikeResult | null> {
  if (typeof articleId !== "string" || !(await publishedArticle(articleId))) return null;
  const visitorHash = await ensureVisitorHash();
  const where = { articleId_visitorHash: { articleId, visitorHash } };
  const existing = await prisma.articleLike.findUnique({ where });
  if (existing) await prisma.articleLike.delete({ where });
  else await prisma.articleLike.create({ data: { articleId, visitorHash } }).catch(() => null); // double click race
  const count = await prisma.articleLike.count({ where: { articleId } });
  return { liked: !existing, count };
}

export type CommentState = { ok?: boolean; error?: string };

export async function postComment(_prev: CommentState, fd: FormData): Promise<CommentState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  // Spam traps: a hidden field people never fill, and a minimum time on the page.
  if (get("website")) return { ok: true };
  const started = Number(get("t"));
  if (!started || Date.now() - started < 4000) return { error: "Please take a moment and try again." };

  const articleId = get("articleId");
  const name = get("name").replace(/\s+/g, " ").slice(0, 60);
  const body = get("body").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").slice(0, 2000);
  if (!name) return { error: "Please add a name to show with your comment." };
  if (body.length < 10) return { error: "Please write a little more." };
  if (/https?:\/\/|www\.|<a\s/i.test(body + name)) return { error: "Please leave out links. Comments with links are not published." };
  if (!(await publishedArticle(articleId))) return { error: "This article is not open for comments." };
  if (!(await captchaOk(fd))) return { error: CAPTCHA_FAILED };

  const ip = await ipHash();
  if (ip) {
    const [hour, day] = await Promise.all([
      prisma.comment.count({ where: { ipHash: ip, createdAt: { gte: new Date(Date.now() - 3600_000) } } }),
      prisma.comment.count({ where: { ipHash: ip, createdAt: { gte: new Date(Date.now() - 86400_000) } } }),
    ]);
    if (hour >= 3 || day >= 10) return { error: "You have posted several comments recently. Please try again later." };
  }
  const dup = await prisma.comment.findFirst({ where: { articleId, body }, select: { id: true } });
  if (dup) return { ok: true };

  await prisma.comment.create({ data: { articleId, name, body, ipHash: ip } });
  return { ok: true };
}
