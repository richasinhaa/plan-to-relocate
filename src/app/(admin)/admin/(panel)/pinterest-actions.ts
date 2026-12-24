"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { createPin } from "@/lib/pinterest";
import { pinPath } from "@/lib/pin-links";
import { absoluteUrl, pillarInfo } from "@/lib/site";

const back = (q: string): never => redirect(`/admin/pinterest/?${q}`);

async function pinOne(id: string) {
  const a = await prisma.article.findUnique({
    where: { id },
    select: { id: true, slug: true, pillar: true, title: true, status: true, metaDescription: true, featuredImage: { select: { alt: true } } },
  });
  if (!a || a.status !== "PUBLISHED") throw new Error("Only published guides can be pinned.");
  const p = pillarInfo(a.pillar);
  const pinId = await createPin({
    board: p.title,
    title: a.title,
    description: a.metaDescription ?? a.title,
    link: absoluteUrl(`/${p.slug}/${a.slug}/`),
    imageUrl: absoluteUrl(pinPath(p.slug, a.slug)),
    alt: a.featuredImage?.alt || a.title,
  });
  await prisma.pinterestPin.create({ data: { articleId: a.id, via: "api", board: p.title, pinId } });
}

/** Pin one guide now, on the board named after its category. The card updates from the reply, without a reload. */
export async function pinGuideNow(id: string): Promise<{ ok: true; at: string } | { ok: false; error: string }> {
  await requireUser(can.publish);
  try {
    await pinOne(id);
    return { ok: true, at: new Date().toISOString() };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** Pin the guides never pinned yet, newest first, a batch at a time (Pinterest limits how fast pins can be made). */
export async function pinMissing() {
  await requireUser(can.publish);
  const todo = await prisma.article.findMany({
    where: { status: "PUBLISHED", noindex: false, pinterestPins: { none: {} } },
    orderBy: { publishedAt: "desc" },
    select: { id: true },
    take: 10,
  });
  let done = 0;
  for (const a of todo) {
    try {
      await pinOne(a.id);
      done++;
    } catch (e) {
      back(`pinned=${done}&error=${encodeURIComponent((e as Error).message)}`);
    }
  }
  back(`pinned=${done}`);
}

/** Forget the connected Pinterest account. */
export async function disconnectPinterest() {
  await requireUser(can.manageSettings);
  await prisma.pinterestConnection.deleteMany({});
  back("disconnected=1");
}
