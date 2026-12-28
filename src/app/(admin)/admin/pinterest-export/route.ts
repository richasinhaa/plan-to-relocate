import { prisma } from "@/lib/db";
import { can, currentUser } from "@/lib/auth";
import { pinPath } from "@/lib/pin-links";
import { infographicFor, infographicPath } from "@/lib/infographics";
import { absoluteUrl, pillarInfo } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Pinterest's bulk-create file allows up to 200 pins. */
const MAX = 200;
const COLS = ["Title", "Media URL", "Pinterest board", "Thumbnail", "Description", "Link", "Publish date", "Keywords"];

function cell(v: string): string {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** A CSV for Pinterest's "Create Pins in bulk": one pin per published guide. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || !can.publish(user.role)) return new Response("Not allowed", { status: 403 });
  const q = new URL(req.url).searchParams;
  const perCategory = q.get("boards") === "category";
  const board = (q.get("board") ?? "").trim() || "Moving Abroad Guides";
  const prefix = (q.get("prefix") ?? "").trim();
  const onlyWithImage = q.get("only") === "image";
  const since = q.get("since") ? new Date(q.get("since")!) : null;
  const part = Math.max(1, Number(q.get("part")) || 1);
  const infographics = q.get("images") === "infographic";

  const articles = await prisma.article.findMany({
    where: {
      status: "PUBLISHED",
      noindex: false,
      ...(onlyWithImage ? { featuredImageId: { not: null } } : {}),
      ...(since && !Number.isNaN(since.getTime()) ? { publishedAt: { gte: since } } : {}),
    },
    orderBy: { publishedAt: "desc" },
    select: { slug: true, pillar: true, title: true, metaDescription: true, keyword: { select: { keyword: true, secondary: true } } },
    skip: (part - 1) * MAX,
    take: MAX,
  });
  const rows = articles.flatMap((a) => {
    const p = pillarInfo(a.pillar);
    const ig = infographics ? infographicFor(a.pillar, a.slug) : null;
    if (infographics && !ig) return [];
    const kw = a.keyword ? [a.keyword.keyword, ...a.keyword.secondary].slice(0, 8).join(", ") : "";
    return [[
      (ig ? ig.title : a.title).slice(0, 100),
      absoluteUrl(ig ? infographicPath(p.slug, a.slug) : pinPath(p.slug, a.slug)),
      perCategory ? `${prefix ? `${prefix} ` : ""}${p.title}` : board,
      "",
      (ig ? `${ig.title}. From our guide: ${a.title}. ${a.metaDescription ?? ""}` : (a.metaDescription ?? a.title)).slice(0, 500),
      absoluteUrl(`/${p.slug}/${a.slug}/`),
      "",
      kw,
    ]];
  });
  const csv = [COLS.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="plantorelocate-${infographics ? "infographics" : "pins"}${part > 1 ? `-part-${part}` : ""}.csv"`,
    },
  });
}
