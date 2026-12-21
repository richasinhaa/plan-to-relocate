import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarClock, FileSearch } from "lucide-react";
import { Container, LinkCard, PrimaryButton, SecondaryButton, SectionHeading } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { latestArticles, publishedCities, publishedComparisons } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { REGION_LABELS, SITE_DESCRIPTION, SITE_NAME, absoluteUrl, pillarInfo } from "@/lib/site";
import { TOOLS } from "@/lib/tools/registry";

export const metadata = pageMetadata({
  title: "PlanToRelocate: Your World. Your Next Move.",
  description: SITE_DESCRIPTION,
  path: "/",
});

export default async function HomePage() {
  const [cities, articles, comparisons] = await Promise.all([publishedCities(), latestArticles(6), publishedComparisons(4)]);
  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <Container className="grid grid-cols-1 items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-700">Your World. Your Next Move.</p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.1] tracking-tight text-navy-900 sm:text-[3.4rem]">
              Where should you live next?
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Compare cities, check what life really costs and plan your move with sourced, dated data and calculators that do the maths for you.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryButton href="/tools/city-comparison/">Compare cities</PrimaryButton>
              <SecondaryButton href="/tools/salary-living-expense-calculator/">Can I afford it?</SecondaryButton>
            </div>
          </div>
          <div className="hidden justify-center lg:flex">
            <Image src="/brand/plantorelocate-emblem.svg" alt="" width={420} height={350} priority className="h-auto w-full max-w-[420px]" />
          </div>
        </Container>
      </section>

      <Container className="py-14">
        <SectionHeading title="Plan with real numbers" intro="Free calculators that show every assumption, so you can see exactly how the result was worked out." />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {TOOLS.map((t) => (
            <LinkCard key={t.slug} href={`/tools/${t.slug}/`} title={t.name} eyebrow="Tool">
              {t.description}
            </LinkCard>
          ))}
        </div>
      </Container>

      {cities.length > 0 && (
        <section className="border-y border-slate-200 bg-white">
          <Container className="py-14">
            <SectionHeading
              title="Popular destinations"
              intro="City guides and cost-of-living data for the places people move to most."
              action={
                <Link href="/cities/" className="inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline">
                  All cities <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {cities.slice(0, 12).map((c) => (
                <LinkCard key={c.slug} href={`/cities/${c.slug}/`} title={c.name} eyebrow={REGION_LABELS[c.country.region]}>
                  {c.country.name} · {c.country.currencyCode}
                </LinkCard>
              ))}
            </div>
          </Container>
        </section>
      )}

      {comparisons.length > 0 && (
        <Container className="py-14">
          <SectionHeading title="Popular comparisons" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {comparisons.map((c) => (
              <LinkCard key={c.slug} href={`/compare/${c.slug}/`} title={`${c.cityA.name} vs ${c.cityB.name}`} eyebrow="Comparison" />
            ))}
          </div>
        </Container>
      )}

      {articles.length > 0 && (
        <Container className="py-14">
          <SectionHeading title="Latest guides" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => {
              const p = pillarInfo(a.pillar);
              return (
                <LinkCard key={a.id} href={`/${p.slug}/${a.slug}/`} title={a.title} eyebrow={p.short}>
                  {a.metaDescription}
                </LinkCard>
              );
            })}
          </div>
        </Container>
      )}

      <Container className="py-14">
        <div className="rounded-3xl bg-navy-900 px-6 py-10 text-white sm:px-10">
          <h2 className="text-2xl font-bold sm:text-3xl">How we research</h2>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
            {[
              { icon: FileSearch, title: "Official sources first", text: "Government statistics agencies, the World Bank and the OECD come before estimates, and we label which is which." },
              { icon: CalendarClock, title: "Every figure is dated", text: "Each number shows its reference period and when we checked it, so you know how current it is." },
              { icon: BadgeCheck, title: "Checked before publishing", text: "A second person verifies figures and sources before anything goes live, and we correct errors openly." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title}>
                <Icon className="h-6 w-6 text-amber-400" aria-hidden />
                <div className="mt-3 font-semibold">{title}</div>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{text}</p>
              </div>
            ))}
          </div>
          <Link href="/methodology/" className="mt-8 inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4">
            Read our methodology <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Container>

      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") }} />
    </>
  );
}
