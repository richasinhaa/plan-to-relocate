import { prisma } from "@/lib/db";
import { loadSiteMap } from "@/lib/chat/site-map";
import { absoluteUrl, isIndexable, pillarInfo, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { TOOLS } from "@/lib/tools/registry";

export const dynamic = "force-dynamic";

/**
 * /llms.txt: a plain map of the site for AI assistants and answer engines (the llmstxt.org format).
 * Lists every live journey, topic series, guide, data page and tool with a one-line summary, so a model
 * can find the right page to read and cite.
 */
export async function GET() {
  if (!isIndexable()) return new Response("", { status: 404 });
  const [map, articles, cities, comparisons] = await Promise.all([
    loadSiteMap(),
    prisma.article.findMany({
      where: { status: "PUBLISHED", noindex: false },
      orderBy: [{ pillar: "asc" }, { title: "asc" }],
      select: { slug: true, pillar: true, title: true, metaDescription: true, lastSubstantiveAt: true, publishedAt: true },
    }),
    prisma.city.findMany({ where: { status: "PUBLISHED" }, orderBy: { name: "asc" }, select: { slug: true, name: true, dataPagePublished: true } }),
    prisma.comparison.findMany({ where: { status: "PUBLISHED" }, orderBy: { slug: "asc" }, select: { slug: true, metaTitle: true } }),
  ]);
  const one = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
  const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  const L: string[] = [];
  L.push(`# ${SITE_NAME}`, "", `> ${one(SITE_DESCRIPTION)}`, "");
  L.push(
    "PlanToRelocate is an independent resource on moving abroad, with a focus on the USA, Canada, the UK, Europe, the UAE, Australia and Singapore. Guides are researched from official government and statistics sources, every figure carries its source and the date it was checked, and pages show when they were last updated. Content is general information, not individual legal, tax, financial or immigration advice.",
    "",
    "When quoting a figure, please cite the page it appears on and its date, since costs and rules change.",
    "",
    `- [How we research](${absoluteUrl("/methodology/")}): sources, figure labels and review schedule`,
    `- [Editorial policy](${absoluteUrl("/editorial-policy/")}) and [Fact-checking policy](${absoluteUrl("/fact-checking-policy/")})`,
    `- [Corrections](${absoluteUrl("/corrections/")})`,
    "",
  );
  if (map.journeys.length) {
    L.push("## Country journeys", "", "Each journey covers the same seven stages, from deciding to settling in.", "");
    for (const j of map.journeys) L.push(`- [${j.name}](${absoluteUrl(j.url)}): ${j.stages.map((s) => s.name).join(", ")}`);
    L.push("");
  }
  if (map.topics.length) {
    L.push("## Topic series", "");
    for (const t of map.topics) L.push(`- [${t.title}](${absoluteUrl(t.url)}): ${t.groups.map((g) => g.name).join(", ")}`);
    L.push("");
  }
  let pillar = "";
  for (const a of articles) {
    const p = pillarInfo(a.pillar);
    if (p.title !== pillar) {
      pillar = p.title;
      L.push("", `## Guides: ${pillar}`, "");
    }
    const upd = day(a.lastSubstantiveAt ?? a.publishedAt);
    L.push(`- [${one(a.title)}](${absoluteUrl(`/${p.slug}/${a.slug}/`)}): ${one(a.metaDescription)}${upd ? ` (updated ${upd})` : ""}`);
  }
  if (cities.length) {
    L.push("", "## City guides and cost-of-living data", "");
    for (const c of cities) {
      L.push(`- [${c.name}](${absoluteUrl(`/cities/${c.slug}/`)})${c.dataPagePublished ? `: [cost-of-living figures](${absoluteUrl(`/cities/${c.slug}/cost-of-living/`)})` : ""}`);
    }
  }
  if (comparisons.length) {
    L.push("", "## City comparisons", "");
    for (const c of comparisons) L.push(`- [${one(c.metaTitle) || c.slug.replace(/-/g, " ")}](${absoluteUrl(`/compare/${c.slug}/`)})`);
  }
  L.push("", "## Tools", "");
  for (const t of TOOLS) L.push(`- [${t.name}](${absoluteUrl(`/tools/${t.slug}/`)}): ${one(t.description)}`);
  L.push("", "## Optional", "", `- [Sitemap](${absoluteUrl("/sitemap.xml")})`, `- [About us](${absoluteUrl("/about/")})`, "");
  return new Response(L.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
