import { prisma } from "@/lib/db";
import { pillarInfo } from "@/lib/site";
import type { GuideOption, Option } from "@/components/admin/push-form";

/** What the notification editor offers: published guides to fill from, uploaded images, and audience choices. */
export async function editorData() {
  const [articles, media, countries, devices, browsers, audience, testers] = await Promise.all([
    prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      select: { id: true, title: true, metaDescription: true, pillar: true, slug: true, featuredImage: { select: { url: true } } },
    }),
    prisma.media.findMany({ orderBy: { createdAt: "desc" }, select: { url: true, alt: true }, take: 300 }),
    prisma.pushSubscriber.groupBy({ by: ["country"], where: { active: true, country: { not: null } }, _count: true, orderBy: { _count: { country: "desc" } }, take: 30 }),
    prisma.pushSubscriber.groupBy({ by: ["device"], where: { active: true, device: { not: null } }, _count: true }),
    prisma.pushSubscriber.groupBy({ by: ["browser"], where: { active: true, browser: { not: null } }, _count: true }),
    prisma.pushSubscriber.count({ where: { active: true } }),
    prisma.pushSubscriber.count({ where: { active: true, isTester: true } }),
  ]);
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const name = (c: string) => {
    try {
      return names.of(c) ?? c;
    } catch {
      return c;
    }
  };
  const guides: GuideOption[] = articles.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.metaDescription ?? "",
    url: `/${pillarInfo(a.pillar).slug}/${a.slug}/`,
    image: a.featuredImage?.url ?? null,
  }));
  const opt = (rows: { _count: number }[], key: "country" | "device" | "browser"): Option[] =>
    rows.map((r) => {
      const v = (r as unknown as Record<string, string>)[key];
      return { value: v, label: key === "country" ? name(v) : v, count: r._count };
    });
  return {
    guides,
    images: media,
    countries: opt(countries, "country"),
    devices: opt(devices, "device"),
    browsers: opt(browsers, "browser"),
    audience,
    testers,
  };
}
