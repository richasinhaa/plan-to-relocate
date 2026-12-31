import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { pillarInfo } from "@/lib/site";
import { freshness, latestNews, newsCountry, newsPath } from "@/lib/news";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const any = (await latestNews(1)).length > 0;
  return pageMetadata({
    title: "Moving abroad news: visa, fee and rule changes",
    description: "The latest official changes for people moving abroad: visa rules, fees, tax and cost-of-living updates, each checked against the government announcement.",
    path: "/news/",
    // An empty listing has nothing for search engines yet.
    noindex: !any,
  });
}

export default async function News() {
  const items = await latestNews(40);
  const now = new Date();
  const [lead, ...rest] = items;
  return (
    <Container>
      <Breadcrumbs items={[{ name: "News", path: "/news/" }]} />
      <PageHeader title="Moving abroad news" intro="Visa rules, fees, tax and cost-of-living changes as governments announce them, each checked against the official source and explained in plain words." />
      {!lead ? (
        <p className="text-slate-600">The first stories are on their way.</p>
      ) : (
        <>
          <Link href={newsPath(lead)} className="group relative block overflow-hidden rounded-3xl bg-navy-950 shadow-[0_24px_60px_-30px_rgb(2_30_57/0.6)]">
            <div className="relative aspect-[16/9] w-full sm:aspect-[21/9]">
              {lead.featuredImage && <Image src={lead.featuredImage.url} alt={lead.featuredImage.alt} fill priority sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover transition duration-500 group-hover:scale-[1.02]" />}
              <span aria-hidden className="absolute inset-0 bg-linear-to-b from-navy-950/0 via-navy-950/55 via-45% to-navy-950/95" />
            </div>
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
                <span className="rounded-full bg-white/95 px-2.5 py-1 text-navy-900">{pillarInfo(lead.pillar).short}</span>
                {newsCountry(lead) && <span className="rounded-full bg-orange-600 px-2.5 py-1 text-white">{newsCountry(lead)}</span>}
                <span className="text-white/85">{freshness(lead.publishedAt!, now)}</span>
              </div>
              <h2 className="max-w-3xl text-2xl font-bold leading-tight text-white [text-shadow:0_1px_10px_rgb(2_16_31/0.6)] sm:text-4xl">{lead.title}</h2>
              {lead.metaDescription && <p className="mt-3 hidden max-w-2xl text-white/85 sm:block">{lead.metaDescription}</p>}
            </div>
          </Link>
          {rest.length > 0 && (
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((a) => (
                <li key={a.id}>
                  <Link href={newsPath(a)} className="group block overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgb(2_30_57/0.25)]">
                    <div className="relative aspect-[16/9] w-full bg-navy-950">
                      {a.featuredImage && <Image src={a.featuredImage.url} alt={a.featuredImage.alt} fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover" />}
                      <span className="absolute left-3 top-3 flex flex-wrap gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wider">
                        <span className="rounded-full bg-white/95 px-2.5 py-1 text-navy-900">{pillarInfo(a.pillar).short}</span>
                        {newsCountry(a) && <span className="rounded-full bg-orange-600 px-2.5 py-1 text-white">{newsCountry(a)}</span>}
                      </span>
                    </div>
                    <div className="p-5">
                      <time dateTime={a.publishedAt!.toISOString()} className="text-xs font-semibold uppercase tracking-wider text-orange-700">{freshness(a.publishedAt!, now)}</time>
                      <h3 className="mt-2 text-lg font-bold leading-snug text-navy-950 group-hover:text-orange-700">{a.title}</h3>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Container>
  );
}
