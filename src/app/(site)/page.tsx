import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowRightLeft,
  BadgeCheck,
  Briefcase,
  CalendarClock,
  GraduationCap,
  Home as HomeIcon,
  MapPin,
  Plane,
  Sun,
  Calculator,
  FileSearch,
  Globe2,
  PiggyBank,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ArticleCard, Container, Eyebrow, LinkCard, PrimaryButton, SecondaryButton, SectionHeading } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { latestArticles, liveSections, publishedCities, publishedComparisons } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { PILLARS, REGION_LABELS, SITE_DESCRIPTION, SITE_NAME, absoluteUrl, pillarInfo } from "@/lib/site";
import type { Pillar } from "@prisma/client";
import { TOOLS } from "@/lib/tools/registry";

export const metadata = pageMetadata({
  title: "PlanToRelocate: Your World. Your Next Move.",
  description: SITE_DESCRIPTION,
  path: "/",
});

const TOOL_ICONS: Record<string, LucideIcon> = {
  "salary-living-expense-calculator": Wallet,
  "relocation-budget-planner": PiggyBank,
  "city-comparison": ArrowRightLeft,
};

const PRINCIPLES = [
  { icon: FileSearch, title: "Official sources first", text: "Government statistics agencies, the World Bank and the OECD come before estimates, and we label which is which." },
  { icon: CalendarClock, title: "Every figure is dated", text: "Each number shows its reference period and when we checked it, so you know how current it is." },
  { icon: BadgeCheck, title: "Checked before publishing", text: "Every figure is re-checked against its source before anything goes live, and we correct errors openly." },
];

const STEPS = [
  { n: "01", title: "Shortlist places", text: "Start with the cities and countries you are weighing up, and what matters most to you." },
  { n: "02", title: "Check real costs", text: "See rent, bills and everyday costs from dated, sourced data, not guesses." },
  { n: "03", title: "Run your numbers", text: "Put your own salary and budget through our calculators to see whether the move works." },
];

const SECTION_ICONS: Record<Pillar, LucideIcon> = {
  WHERE_TO_LIVE: MapPin,
  COST_OF_LIVING: Wallet,
  RELOCATION: Plane,
  HOUSING: HomeIcon,
  CAREER: Briefcase,
  MONEY: PiggyBank,
  EDUCATION: GraduationCap,
  LIFESTYLE: Sun,
};

export default async function HomePage() {
  const [cities, articles, comparisons, sections] = await Promise.all([publishedCities(), latestArticles(9), publishedComparisons(4), liveSections()]);
  const topics = PILLARS.filter((p) => sections.count(p.pillar) > 0);
  const [featuredTool, ...otherTools] = TOOLS;
  return (
    <>
      {/* HERO — dark, full-bleed, sits behind the floating header */}
      <section className="relative isolate -mt-[68px] overflow-hidden bg-navy-950 pt-[68px] text-white sm:-mt-[76px] sm:pt-[76px]">
        <div aria-hidden className="absolute inset-0 -z-10">
          <div className="bg-grid absolute inset-0" />
          <div className="absolute -right-72 -top-72 h-[60rem] w-[60rem] bg-[radial-gradient(closest-side,rgb(234_88_12/0.3),transparent)]" />
          <div className="absolute -left-64 top-16 h-[52rem] w-[52rem] bg-[radial-gradient(closest-side,rgb(14_165_233/0.2),transparent)]" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent to-navy-950" />
        </div>

        <Container className="grid grid-cols-1 items-center gap-14 pb-20 pt-16 sm:pb-28 sm:pt-24 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <Eyebrow dark>Your World. Your Next Move.</Eyebrow>
            <h1 className="text-[2.9rem] font-bold leading-[1.02] tracking-tight sm:text-7xl">
              Where should you <span className="text-gradient">live next?</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300 sm:text-xl">
              Compare cities, check what life really costs and plan your move with sourced, dated data and calculators that do the maths for you.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <PrimaryButton href="/tools/city-comparison/">
                Compare cities <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
              <SecondaryButton href="/tools/salary-living-expense-calculator/" dark>
                Can I afford it?
              </SecondaryButton>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-400">
              {["Free to use", "Official sources first", "Every figure dated"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 text-amber-400" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Visual: emblem in a glowing orb, with orbit ring and floating feature chips */}
          <div className="relative mx-auto hidden aspect-square w-full max-w-[30rem] lg:block" aria-hidden>
            <div className="animate-orbit absolute inset-0 rounded-full border border-dashed border-white/15" />
            <div className="absolute inset-10 rounded-full border border-white/10 bg-white/[0.03]" />
            <div className="absolute inset-20 rounded-full bg-linear-to-br from-sky-200/90 to-white shadow-[0_0_120px_-10px_rgb(245_145_35/0.6)]" />
            <Image
              src="/brand/plantorelocate-emblem.svg"
              alt=""
              width={420}
              height={350}
              priority
              className="absolute left-1/2 top-1/2 w-[62%] -translate-x-1/2 -translate-y-1/2"
            />
            <FloatChip className="left-0 top-14" icon={Calculator} title="Salary check" text="Will your pay cover it?" />
            <FloatChip className="-right-4 top-1/2 [animation-delay:1.5s]" icon={ArrowRightLeft} title="City vs city" text="Side-by-side costs" />
            <FloatChip className="bottom-8 left-8 [animation-delay:3s]" icon={Globe2} title="Sourced data" text="Dated and referenced" />
          </div>
        </Container>
      </section>

      {/* TOPICS — every live section */}
      {topics.length > 0 && (
        <Container className="pt-20 sm:pt-28">
          <SectionHeading eyebrow="Topics" title="Browse guides by topic" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {topics.map((t) => {
              const Icon = SECTION_ICONS[t.pillar];
              const n = sections.count(t.pillar);
              return (
                <Link
                  key={t.pillar}
                  href={`/${t.slug}/`}
                  className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-4 transition sm:p-6 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_40px_-20px_rgb(2_30_57/0.35)]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy-900 text-white">
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                  <div className="font-display mt-4 text-base font-semibold text-navy-900 sm:mt-5 sm:text-lg">{t.title}</div>
                  <p className="mt-1.5 hidden flex-1 text-sm leading-relaxed text-slate-600 sm:block">{t.description}</p>
                  <div className="mt-3 flex flex-1 items-end justify-between text-sm font-semibold text-orange-700 sm:mt-4 sm:flex-none">
                    <span>{n} guide{n === 1 ? "" : "s"}</span>
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
                  </div>
                </Link>
              );
            })}
          </div>
        </Container>
      )}

      {/* TOOLS — bento grid */}
      <Container className="py-20 sm:py-28">
        <SectionHeading
          eyebrow="Free tools"
          title="Plan with real numbers"
          intro="Calculators that show every assumption, so you can see exactly how each result was worked out."
          action={
            <Link href="/tools/" className="inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline">
              All tools <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ToolTile tool={featuredTool} large />
          <div className="grid grid-cols-1 gap-5">
            {otherTools.map((t) => (
              <ToolTile key={t.slug} tool={t} />
            ))}
          </div>
        </div>
      </Container>

      {/* HOW IT WORKS */}
      <section className="relative overflow-hidden border-y border-slate-200/70 bg-white">
        <div aria-hidden className="bg-grid-light absolute inset-0" />
        <Container className="relative py-20 sm:py-24">
          <SectionHeading eyebrow="How it works" title="From “maybe” to a plan in three steps" />
          <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-3xl border border-slate-200/80 bg-white/90 p-7">
                <div className="font-display text-5xl font-bold text-gradient">{s.n}</div>
                <div className="font-display mt-4 text-xl font-semibold text-navy-900">{s.title}</div>
                <p className="mt-2 leading-relaxed text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {cities.length > 0 && (
        <Container className="py-20 sm:py-24">
          <SectionHeading
            eyebrow="Destinations"
            title="Popular destinations"
            intro="City guides and cost-of-living data for the places people move to most."
            action={
              <Link href="/cities/" className="inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline">
                All cities <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {cities.slice(0, 12).map((c) => (
              <LinkCard key={c.slug} href={`/cities/${c.slug}/`} title={c.name} eyebrow={REGION_LABELS[c.country.region]}>
                {c.country.name} · {c.country.currencyCode}
              </LinkCard>
            ))}
          </div>
        </Container>
      )}

      {comparisons.length > 0 && (
        <Container className="py-20 sm:py-24">
          <SectionHeading eyebrow="Head to head" title="Popular comparisons" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {comparisons.map((c) => (
              <LinkCard key={c.slug} href={`/compare/${c.slug}/`} title={`${c.cityA.name} vs ${c.cityB.name}`} eyebrow="Comparison" />
            ))}
          </div>
        </Container>
      )}

      {articles.length > 0 && (
        <Container className="py-20 sm:py-24">
          <SectionHeading eyebrow="Guides" title="Latest guides" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => {
              const p = pillarInfo(a.pillar);
              return (
                <ArticleCard key={a.id} href={`/${p.slug}/${a.slug}/`} title={a.title} eyebrow={p.short} image={a.featuredImage}>
                  {a.metaDescription}
                </ArticleCard>
              );
            })}
          </div>
        </Container>
      )}

      {/* RESEARCH — dark panel with glow */}
      <Container className="py-20 sm:py-24">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-navy-950 px-6 py-12 text-white sm:px-12 sm:py-16">
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="bg-grid absolute inset-0" />
            <div className="absolute -bottom-64 -right-44 h-[40rem] w-[40rem] bg-[radial-gradient(closest-side,rgb(234_88_12/0.3),transparent)]" />
          </div>
          <Eyebrow dark>Our standards</Eyebrow>
          <h2 className="max-w-2xl text-3xl font-bold sm:text-[2.5rem] sm:leading-[1.1]">Research you can check for yourself</h2>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {PRINCIPLES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl border border-white/10 bg-white/[0.06] p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-orange-500 to-amber-400 text-white">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <div className="font-display mt-5 text-lg font-semibold">{title}</div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{text}</p>
              </div>
            ))}
          </div>
          <Link href="/methodology/" className="mt-10 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-navy-900 transition hover:bg-slate-100">
            Read our methodology <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Container>

      {/* CTA */}
      <Container className="pb-4">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-linear-to-br from-orange-600 via-orange-500 to-amber-400 px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <Sparkles aria-hidden className="mx-auto h-8 w-8 opacity-90" />
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-bold sm:text-5xl sm:leading-[1.05]">Know your number before you move</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/90">Check whether a salary covers rent, bills and everyday life in the city you have in mind.</p>
          <Link
            href="/tools/salary-living-expense-calculator/"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-navy-950 px-7 py-4 font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-navy-900"
          >
            Try the salary calculator <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Container>

      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") }} />
    </>
  );
}

function FloatChip({ className, icon: Icon, title, text }: { className: string; icon: LucideIcon; title: string; text: string }) {
  return (
    <div className={`animate-float absolute flex items-center gap-3 rounded-2xl border border-white/15 bg-navy-900/95 py-2.5 pl-2.5 pr-4 shadow-2xl ${className}`}>
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-orange-500 to-amber-400">
        <Icon className="h-4 w-4 text-white" />
      </div>
      <div>
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-slate-400">{text}</div>
      </div>
    </div>
  );
}

function ToolTile({ tool, large }: { tool: (typeof TOOLS)[number]; large?: boolean }) {
  const Icon = TOOL_ICONS[tool.slug] ?? Calculator;
  return (
    <Link
      href={`/tools/${tool.slug}/`}
      className={`group relative flex flex-col overflow-hidden rounded-[1.75rem] border p-7 transition duration-200 hover:-translate-y-1 sm:p-8 ${
        large
          ? "border-navy-900 bg-navy-900 text-white hover:shadow-[0_30px_60px_-25px_rgb(2_30_57/0.6)]"
          : "border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-[0_24px_50px_-24px_rgb(2_30_57/0.3)]"
      }`}
    >
      {large && (
        <div aria-hidden className="absolute -right-48 -top-48 h-[30rem] w-[30rem] bg-[radial-gradient(closest-side,rgb(234_88_12/0.4),transparent)]" />
      )}
      <div
        className={`relative flex h-12 w-12 items-center justify-center rounded-2xl ${
          large ? "bg-linear-to-br from-orange-500 to-amber-400 text-white" : "bg-orange-50 text-orange-700"
        }`}
      >
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <div className={`font-display relative mt-6 font-semibold leading-tight ${large ? "text-3xl" : "text-2xl text-navy-900"}`}>{tool.name}</div>
      <p className={`relative mt-3 max-w-md leading-relaxed ${large ? "text-slate-300" : "text-slate-600"}`}>{tool.description}</p>
      {large && (
        <div aria-hidden className="relative mt-8 flex flex-1 items-end gap-2">
          {[38, 62, 48, 80, 56, 92, 70].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-lg bg-linear-to-t from-white/10 to-white/30 transition-all duration-500 group-hover:from-orange-500/40 group-hover:to-amber-300/70"
              style={{ height: `${h}px` }}
            />
          ))}
        </div>
      )}
      <div className={`relative mt-6 inline-flex items-center gap-1.5 font-semibold ${large ? "text-amber-400" : "text-orange-700"}`}>
        Open tool <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
      </div>
    </Link>
  );
}
