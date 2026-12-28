"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { createPin } from "@/lib/pinterest";
import { pinPath } from "@/lib/pin-links";
import { infographicFor, infographicPath } from "@/lib/infographics";

export type PinKind = "guide" | "infographic";
import { absoluteUrl, pillarInfo } from "@/lib/site";

const back = (q: string): never => redirect(`/admin/pinterest/?${q}`);

async function pinOne(id: string, kind: PinKind = "guide") {
  const a = await prisma.article.findUnique({
    where: { id },
    select: { id: true, slug: true, pillar: true, title: true, status: true, metaDescription: true, featuredImage: { select: { alt: true } } },
  });
  if (!a || a.status !== "PUBLISHED") throw new Error("Only published guides can be pinned.");
  const p = pillarInfo(a.pillar);
  const ig = kind === "infographic" ? infographicFor(a.pillar, a.slug) : null;
  if (kind === "infographic" && !ig) throw new Error("This guide has no infographic.");
  const description = a.metaDescription ?? a.title;
  const pinId = await createPin({
    board: p.title,
    title: ig ? ig.title : a.title,
    description: ig ? `${ig.subtitle ? `${ig.subtitle} ` : ""}From our guide: ${a.title}. ${description}`.slice(0, 500) : description,
    link: absoluteUrl(`/${p.slug}/${a.slug}/`),
    imageUrl: absoluteUrl(ig ? infographicPath(p.slug, a.slug) : pinPath(p.slug, a.slug)),
    alt: ig ? `Infographic: ${ig.title}` : a.featuredImage?.alt || a.title,
  });
  await prisma.pinterestPin.create({ data: { articleId: a.id, via: "api", board: p.title, pinId, kind } });
}

/** Pin one guide now, on the board named after its category. The card updates from the reply, without a reload. */
export async function pinGuideNow(id: string, kind: PinKind = "guide"): Promise<{ ok: true; at: string } | { ok: false; error: string }> {
  await requireUser(can.publish);
  try {
    await pinOne(id, kind);
    return { ok: true, at: new Date().toISOString() };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** Pin the guides never pinned yet, newest first, a batch at a time (Pinterest limits how fast pins can be made). */
export async function pinMissing(form: FormData) {
  await requireUser(can.publish);
  const kind: PinKind = form.get("kind") === "infographic" ? "infographic" : "guide";
  const candidates = await prisma.article.findMany({
    where: { status: "PUBLISHED", noindex: false, pinterestPins: { none: { kind } } },
    orderBy: { publishedAt: "desc" },
    select: { id: true, pillar: true, slug: true },
    take: kind === "infographic" ? 200 : 10,
  });
  const todo = (kind === "infographic" ? candidates.filter((a) => infographicFor(a.pillar, a.slug)) : candidates).slice(0, 10);
  let done = 0;
  for (const a of todo) {
    try {
      await pinOne(a.id, kind);
      done++;
    } catch (e) {
      back(`pinned=${done}&error=${encodeURIComponent((e as Error).message)}`);
    }
  }
  back(`pinned=${done}${kind === "infographic" ? "&view=infographic" : ""}`);
}

/** Forget the connected Pinterest account. */
export async function disconnectPinterest() {
  await requireUser(can.manageSettings);
  await prisma.pinterestConnection.deleteMany({});
  back("disconnected=1");
}
