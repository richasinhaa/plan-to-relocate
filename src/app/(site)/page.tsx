import { freshness, latestNews, newsCountry, newsPath } from "@/lib/news";
import { StoryViewer } from "@/components/story-viewer";
import { TOOLS } from "@/lib/tools/registry";
import Image from "next/image";
import { guideCountry } from "@/lib/guide-country";
import Link from "next/link";
import {
  ArrowRight,
  ArrowRightLeft,
  BadgeCheck,
  Banknote,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  HeartPulse,
  Home as HomeIcon,
  KeyRound,
  Compass,
  Stamp,
  Layers,
  ListOrdered,
  MapPin,
  PawPrint,
  PiggyBank,
  Plane,
  Scale,
  Search,
  Truck,
  Wallet,
  Ship,
  type LucideIcon } from "lucide-react";
import type { ServiceCategory } from "@prisma/client";
import { Container, type CardImage } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { UpdatesForm } from "@/components/leads";
import type { GuideItem } from "@/components/home/guide-tabs";
import { prisma } from "@/lib/db";
import { latestArticles, liveSections } from "@/lib/data";
import { CLUSTERS, STANDARD_STAGES, liveJourneys, liveTopics } from "@/lib/clusters";
import { JourneyCards, PhaseTrack, TopicTiles } from "@/components/home/explore";
import { journeyShort } from "@/lib/journey-label";
import { COUNTRY_PRIORITY, COUNTRY_SHORT, HOME_SERVICE_CATEGORIES, homeImages } from "@/lib/home-images";
import { pageMetadata } from "@/lib/seo";
import { figuresWorthKnowing, mostReadThisWeek } from "@/lib/home-content";
import { storyGuides, storyPath } from "@/lib/stories";
import { SERVICE_CATEGORIES } from "@/lib/services";
import { PILLARS, SITE_DESCRIPTION, SITE_NAME, absoluteUrl, pillarInfo } from "@/lib/site";

export const metadata = pageMetadata({
  title: "PlanToRelocate: Your World. Your Next Move.",
  description: SITE_DESCRIPTION,
  path: "/",
});

const SERVICE_ICONS: Partial<Record<ServiceCategory, LucideIcon>> = {
  MOVERS: Truck,
  HEALTH_INSURANCE: HeartPulse,
  RENTAL_AGENTS: HomeIcon,
  IMMIGRATION_ADVICE: Scale,
  MONEY_TRANSFER: Banknote,
  PET_RELOCATION: PawPrint,
};

const shortDate = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d) : null);
/** Every calculator and tool under /tools/, counted from the registry so new tools show up on their own. */
const CALCULATORS = TOOLS.length;


const plural = (n: number, word: string, many = `${word}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? word : many}`;

export default async function HomePage() {
  const [countriesRaw, articles, sections, images, providerGroups, counts, series, topics] = await Promise.all([
    prisma.country.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, name: true, cities: { where: { status: "PUBLISHED" }, select: { name: true }, orderBy: { name: "asc" } } },
    }),
    latestArticles(24),
    liveSections(),
    homeImages(),
    prisma.serviceProvider.findMany({ where: { published: true }, select: { category: true } }),
    Promise.all([
      prisma.article.count({ where: { status: "PUBLISHED" } }),
      prisma.city.count({ where: { status: "PUBLISHED" } }),
      prisma.serviceProvider.count({ where: { published: true } }),
    ]),
    liveJourneys(),
    liveTopics(),
  ]);
  const [guideCount, cityCount, providerCount] = counts;
  const [figures, storyList, news] = await Promise.all([figuresWorthKnowing(6).catch(() => []), storyGuides().catch(() => []), latestNews(4).catch(() => [])]);
  // Quick visual stories: the newest Web Stories, at the end of the page.
  const stories = storyList.slice(0, 12);

  const rank = (slug: string) => (COUNTRY_PRIORITY.indexOf(slug) + 1 || 99);
  const countries = countriesRaw.sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name));
  const live = (slug: string) => PILLARS.some((p) => p.slug === slug && sections.count(p.pillar) > 0);

  const quick: { href: string; icon: LucideIcon; label: string }[] = [
    ...(series.length ? [{ href: "#journeys", icon: ListOrdered, label: "Country journeys" }] : []),
    ...(topics.length ? [{ href: "#topics", icon: Layers, label: "Topic series" }] : []),
    ...(series.length ? [{ href: "/my-move-plan/", icon: ClipboardCheck, label: "My move plan" }] : [{ href: "/relocation-planner/", icon: ClipboardCheck, label: "Step-by-step planner" }]),
    { href: "/tools/", icon: Calculator, label: "Relocation tools" },
    ...(live("housing") ? [{ href: "/housing/", icon: HomeIcon, label: "Housing and rentals" }] : []),
    ...(live("career") ? [{ href: "/career/", icon: Briefcase, label: "Work abroad" }] : []),
    { href: "/services/", icon: Truck, label: "Relocation services" },
    ...(live("relocation") ? [{ href: "/relocation/", icon: Plane, label: "Moving guides" }] : []),
  ].slice(0, 5);

  // The quiz is the big card on larger screens, so its tile only shows on phones; the planner tile fills its place there.
  const tools: { href: string; icon: LucideIcon; label: string; only?: string }[] = [
    { href: "/tools/where-should-i-move-quiz/", icon: Compass, label: "Where should I move? quiz", only: "sm:hidden" },
    { href: "/tools/work-visa-finder/", icon: Stamp, label: "Work visa finder" },
    { href: "/tools/take-home-pay-calculator/", icon: Banknote, label: "Take-home pay" },
    { href: "/tools/rent-affordability-calculator/", icon: KeyRound, label: "Rent affordability" },
    { href: "/tools/relocation-budget-planner/", icon: PiggyBank, label: "Relocation cost calculator" },
    { href: "/tools/salary-living-expense-calculator/", icon: Wallet, label: "Salary calculator" },
    { href: "/tools/shipping-cost-calculator/", icon: Ship, label: "Shipping cost" },
    { href: "/tools/city-comparison/", icon: ArrowRightLeft, label: "City vs City" },
  ];

  const perCategory = (k: ServiceCategory) => providerGroups.filter((p) => p.category === k).length;
  const services = HOME_SERVICE_CATEGORIES.map((k) => ({ ...SERVICE_CATEGORIES.find((c) => c.key === k)!, n: perCategory(k), image: images[`service:${k}`] })).filter((s) => s.n > 0);

  const guides: GuideItem[] = articles.map((a) => {
    const p = pillarInfo(a.pillar);
    return { id: a.id, href: `/${p.slug}/${a.slug}/`, title: a.title, pillar: a.pillar, pillarLabel: p.short, country: guideCountry(`${p.slug}/${a.slug}`), date: shortDate(a.lastSubstantiveAt ?? a.publishedAt), image: a.featuredImage };
  });
  // Latest guides: the newest with a photo from different countries (then different topics), so the row isn't
  // three guides about one place when several were published together.
  const latest: GuideItem[] = [];
  for (const g of guides.filter((x) => x.image)) {
    if (latest.length === 3) break;
    if (latest.some((l) => (g.country && l.country === g.country) || (!g.country && l.pillar === g.pillar))) continue;
    latest.push(g);
  }
  for (const g of guides.filter((x) => x.image)) if (latest.length < 3 && !latest.includes(g)) latest.push(g);
  const popular = await mostReadThisWeek(5, latest.map((g) => g.id)).catch(() => []);

  const stats = [
    { icon: ClipboardCheck, value: guideCount, label: "Relocation guides" },
    { icon: Building2, value: countries.length, label: `Countries and ${plural(cityCount, "city", "cities")} covered` },
    { icon: BadgeCheck, value: providerCount, label: "Relocation companies listed" },
    { icon: Calculator, value: CALCULATORS, label: "Calculators and tools" },
  ].filter((s) => s.value > 0);

  const hero = images.hero;
  /** Extra classes for hero text sitting on the dark photo overlay (below lg). */
  const onPhoto = (cls: string) => (hero ? cls : "");
  const destinationJourneys = series.filter((j) => j.kind === "destination");
  // Each country journey's card photo: the image chosen for its first country in admin.
  const journeyCards = destinationJourneys.map((j) => ({ ...j, image: images[`country:${CLUSTERS.find((c) => c.slug === j.slug)?.countries?.[0]}`] ?? null }));
  const otherJourneys = series.filter((j) => j.kind !== "destination");

  return (
    <>
      {/* HERO: photo-led, with search */}
      <section className="relative isolate -mt-[68px] overflow-hidden bg-[#f4f7fb] pt-[68px] sm:-mt-[76px] sm:pt-[76px]">
        {hero ? (
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="absolute inset-0 lg:left-[30%]">
              <Image src={hero.url} alt="" fill priority sizes="(min-width: 1024px) 70vw, 100vw" className="object-cover object-right" />
            </div>
            <div className="absolute inset-0 bg-linear-to-b from-white/95 via-white/90 to-[#f4f7fb]/80 lg:bg-linear-to-r lg:from-[#f4f7fb] lg:from-30% lg:via-[#f4f7fb]/80 lg:via-45% lg:to-transparent lg:to-70%" />
          </div>
        ) : (
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="bg-grid-light absolute inset-0" />
            <div className="absolute -right-40 -top-40 h-[44rem] w-[44rem] bg-[radial-gradient(closest-side,rgb(251_146_60/0.28),transparent)]" />
            <div className="absolute -left-40 top-20 h-[40rem] w-[40rem] bg-[radial-gradient(closest-side,rgb(56_189_248/0.2),transparent)]" />
            {/* Emblem in a glowing orb: a turning conic halo, orbit rings with destination pins and a plane, floating cards. */}
            <div className="pointer-events-none absolute right-[4%] top-[50%] isolate z-0 hidden h-[24rem] w-[24rem] -translate-y-1/2 xl:block 2xl:right-[7%] 2xl:top-[54%] 2xl:h-[27rem] 2xl:w-[27rem]">
              {/* Halo */}
              <div className="animate-glow absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgb(251_146_60/0.35),rgb(56_189_248/0.12)_60%,transparent)]" />
              <div className="animate-orbit-slow absolute inset-2 rounded-full bg-[conic-gradient(from_0deg,rgb(249_115_22/0.0),rgb(249_115_22/0.35),rgb(56_189_248/0.3),rgb(249_115_22/0.0)_70%)] blur-xl" />

              {/* Outer dashed orbit with a plane */}
              <div className="animate-orbit absolute inset-0 rounded-full border-2 border-dashed border-navy-900/15">
                <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rotate-90 rounded-full bg-white p-1.5 shadow-md ring-1 ring-slate-200">
                  <Plane className="h-4 w-4 text-orange-600" />
                </div>
              </div>

              {/* Inner ring with destination pins that stay upright as they circle */}
              <div className="animate-orbit-rev absolute inset-7 rounded-full border border-navy-900/10 bg-white/45">
                {ORBIT_PINS.map((pin, k) => (
                  <div key={pin} className="absolute inset-0" style={{ transform: `rotate(${k * 90 + 45}deg)` }}>
                    <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2">
                      <div style={{ transform: `rotate(${-(k * 90 + 45)}deg)` }}>
                        <div className="animate-orbit flex items-center gap-1 whitespace-nowrap rounded-full bg-navy-900 px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg">
                          <MapPin className="h-3 w-3 text-orange-400" aria-hidden />
                          {pin}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Orb and emblem */}
              <div className="absolute inset-16 rounded-full bg-linear-to-br from-sky-100 via-white to-orange-50 shadow-[0_0_100px_-10px_rgb(245_145_35/0.55),inset_0_-12px_30px_-10px_rgb(2_30_57/0.12)] ring-1 ring-white" />
              <div className="animate-float absolute inset-16 [animation-duration:8s]">
                <Image src="/brand/plantorelocate-emblem.svg" alt="" width={420} height={350} priority className="absolute left-1/2 top-1/2 w-[72%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_12px_18px_rgb(2_30_57/0.18)]" />
              </div>

              <FloatChip className="-left-12 -top-14" delay={0.2} icon={Calculator} title="Salary check" text="Will your pay cover it?" />
              <FloatChip className="-bottom-12 -right-6" delay={0.5} icon={ArrowRightLeft} title="City vs city" text="Side-by-side costs" />
              <FloatChip className="-right-10 -top-10" delay={0.8} icon={BadgeCheck} title="Sourced data" text="Dated and referenced" />
            </div>
          </div>
        )}

        <Container className="pb-8 pt-7 sm:pb-14 sm:pt-20">
          <div className="max-w-2xl">
            <div className={`text-xs font-bold uppercase tracking-[0.14em] text-navy-700 sm:text-sm ${onPhoto("max-lg:text-orange-700")}`}>The international relocation platform</div>
            {/* The hero headline stays the same: change the description below if the offer changes, never the headline. */}
            <h1 className="mt-3 text-[2.35rem] font-bold leading-[1.04] tracking-tight text-navy-950 sm:text-6xl">Plan, move and settle abroad with confidence</h1>
            <p className={`mt-4 max-w-xl text-[1.05rem] leading-relaxed text-slate-700 sm:mt-5 sm:text-lg ${onPhoto("max-lg:font-medium max-lg:text-slate-800")}`}>
              Practical guides, official cost figures, calculators and checked services, with a step-by-step journey from deciding where to go to settling in.
            </p>
            {series.length > 0 && (
              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                <a href="#journeys" className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-3 py-3.5 font-semibold sm:px-6 text-white shadow-[0_12px_30px_-12px_rgb(234_88_12/0.7)] transition hover:bg-orange-700">
                  <span className="sm:hidden">Pick a country</span>
                  <span className="max-sm:hidden">Choose your country</span>
                  <ArrowRight className="h-4 w-4 max-sm:hidden" aria-hidden />
                </a>
                <Link href="/my-move-plan/" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-3 py-3.5 font-semibold text-navy-900 transition hover:border-slate-400 sm:px-5">
                  <span className="sm:hidden">My move plan</span>
                  <span className="max-sm:hidden">Build my move plan</span>
                </Link>
              </div>
            )}

            <form action="/search/" method="get" role="search" className="mt-4 flex sm:mt-7 items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 pl-4 shadow-[0_12px_40px_-16px_rgb(2_30_57/0.35)]">
              <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
              <label htmlFor="home-search" className="sr-only">Search guides</label>
              <input id="home-search" name="q" type="search" minLength={2} maxLength={100} placeholder="Search guides and costs…" className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none placeholder:text-slate-400" />
              <button className="rounded-xl bg-orange-600 px-4 py-2.5 font-semibold text-white transition hover:bg-orange-700 sm:px-6">Search</button>
            </form>

            {destinationJourneys.length > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-sm sm:gap-2">
                <span className="font-semibold text-navy-900 max-sm:w-full max-sm:text-xs max-sm:uppercase max-sm:tracking-[0.12em] max-sm:text-slate-600">Country journeys:</span>
                {destinationJourneys.slice(0, 7).map((j) => (
                  <Link key={j.slug} href={`/guides/${j.slug}/`} className="rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 font-medium text-navy-900 transition hover:border-orange-300 hover:text-orange-700">
                    <span className="sm:hidden">{journeyShort(j.name).split(" ")[0]}</span>
                    <span className="max-sm:hidden">{journeyShort(j.name)}</span>
                  </Link>
                ))}
              </div>
            ) : countries.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold text-navy-900">Popular:</span>
                {countries.slice(0, 6).map((c) => (
                  <Link key={c.slug} href={`/countries/${c.slug}/`} className="rounded-full border border-slate-200 bg-white/90 px-3 py-1 font-medium text-navy-900 transition hover:border-orange-300 hover:text-orange-700">
                    {COUNTRY_SHORT[c.slug] ?? c.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <nav aria-label="Start here" className="mt-10 grid max-sm:hidden grid-cols-2 gap-2 rounded-2xl border border-white/70 bg-white/95 p-2 shadow-[0_10px_30px_-18px_rgb(2_30_57/0.35)] sm:grid-cols-3 lg:max-w-4xl lg:grid-cols-5">
            {quick.map(({ href, icon: Icon, label }) => (
              <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold leading-tight text-navy-900 transition hover:bg-orange-50">
                <Icon className="h-6 w-6 shrink-0 text-navy-700" aria-hidden /> {label}
              </Link>
            ))}
          </nav>
        </Container>
      </section>

      {/* LATEST NEWS: official changes for movers, newest first, with how long ago each was published. */}
      {news.length > 0 && (
        <Container className="pt-10 sm:pt-16">
          <div className="rounded-3xl border border-orange-200 bg-orange-50/60 p-5 sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-navy-950 sm:text-xl">
                <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-500 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-orange-600" /></span>
                Latest relocation news
              </h2>
              <Link href="/news/" className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:text-orange-700">All news <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {news.map((n) => (
                <li key={n.id}>
                  <Link href={newsPath(n)} className="group flex gap-4">
                    <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl bg-navy-950 sm:w-32">
                      {n.featuredImage && <Image src={n.featuredImage.url} alt={n.featuredImage.alt} fill sizes="128px" className="object-cover" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                        {newsCountry(n) && <span className="rounded-full bg-orange-600 px-2 py-0.5 text-[0.65rem] text-white">{newsCountry(n)}</span>}
                        <span className="text-orange-700">{freshness(n.publishedAt!)}</span>
                      </div>
                      <div className="mt-1 font-bold leading-snug text-navy-950 group-hover:text-orange-700">{n.title}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      )}

      {/* FRESH THIS WEEK: the newest guides as large photo cards with their dates, the card look Google Discover uses.
          A row of Web Stories follows. */}
      {guides.some((g) => g.image) && (
        <Container className="pt-10 sm:pt-20">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-6">
            <div className="max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Fresh this week</div>
              <h2 className="mt-2 text-[1.75rem] font-bold leading-tight text-navy-950 sm:text-[2.6rem]">Latest guides</h2>
            </div>
            <Link href="/all-guides/" className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-orange-700">
              All guides <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3">
            {latest.map((g, i) => (
                <Link
                  key={g.id}
                  href={g.href}
                  className={`group relative block overflow-hidden rounded-3xl bg-navy-950 shadow-[0_24px_60px_-30px_rgb(2_30_57/0.55)] ${i === 0 ? "aspect-[4/3] lg:col-span-2 lg:row-span-2 lg:aspect-auto lg:min-h-[30rem]" : "aspect-[16/9]"}`}
                >
                  <Image
                    src={g.image!.url}
                    alt={g.image!.alt}
                    fill
                    sizes={i === 0 ? "(min-width: 1024px) 760px, 100vw" : "(min-width: 1024px) 380px, 100vw"}
                    className="object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                  <span aria-hidden className="absolute inset-0 bg-linear-to-b from-navy-950/0 via-navy-950/55 via-45% to-navy-950/95" />
                  <span className="absolute left-4 top-4 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-[0.7rem] font-semibold uppercase tracking-wider text-navy-900">{g.pillarLabel}</span>
                    {g.country && <span className="rounded-full bg-orange-600 px-2.5 py-1 text-[0.7rem] font-semibold uppercase tracking-wider text-white">{g.country}</span>}
                  </span>
                  <span className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6">
                    <span className={`block font-bold leading-tight text-white [text-shadow:0_2px_12px_rgb(2_16_31/0.6)] ${i === 0 ? "text-xl sm:text-3xl" : "text-lg"}`}>{g.title}</span>
                    {g.date && <span className="mt-2 block text-xs font-semibold text-white/90 [text-shadow:0_1px_8px_rgb(2_16_31/0.6)]">Updated {g.date}</span>}
                  </span>
                </Link>
              ))}
          </div>
        </Container>
      )}

      {/* NUMBERS WORTH KNOWING: six verified figures from different cities, a new set each day, each with its source and date. */}
      {figures.length >= 3 && (
        <section className="mt-12 bg-navy-950 py-12 text-white sm:mt-20 sm:py-16">
          <Container>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div className="max-w-2xl">
                <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-400">Numbers worth knowing</div>
                <h2 className="mt-2 text-[1.75rem] font-bold leading-tight sm:text-[2.6rem]">What life actually costs abroad</h2>
                <p className="mt-2 text-slate-300">Checked figures from official and named sources.</p>
              </div>
              <Link href="/cities/" className="inline-flex items-center gap-1 text-sm font-semibold text-orange-300 hover:text-orange-200">
                All city costs <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {figures.map((f) => (
                <Link key={f.id} href={f.href} className="group rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition hover:border-orange-400/50 hover:bg-white/[0.07] sm:p-6">
                  <div className="flex items-center justify-between gap-3 text-sm font-semibold text-slate-300">
                    <span>{f.label}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-600 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-white">
                      <MapPin className="h-3 w-3" aria-hidden /> {f.place}
                    </span>
                  </div>
                  <div className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-[2.6rem]">
                    {f.value}
                    {f.unit && <span className="ml-1 text-lg font-semibold text-slate-400">{f.unit}</span>}
                  </div>
                  <div className="mt-3 line-clamp-2 text-xs text-slate-400">
                    {f.period} · {f.source}
                  </div>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* COUNTRY JOURNEYS: the heart of the site. Every journey has the same four phases and seven stages. */}
      {series.length > 0 && (
        <section id="journeys" className="scroll-mt-24 pt-10 sm:pt-24">
          <Container>
            <div className="max-w-3xl">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Explore relocation journeys</div>
              <h2 className="mt-2 text-[1.75rem] font-bold leading-tight text-navy-950 sm:text-[2.6rem]">Country-based pathways, from first idea to settled in</h2>
              <p className="mt-3 text-slate-700 sm:text-lg">Every country journey follows the same seven stages, so you always know where you are and what comes next.<span className="max-sm:hidden"> Start at the beginning, or jump straight to the stage you&apos;re at.</span></p>
            </div>
            <div className="mt-6 sm:mt-8">
              <PhaseTrack stages={STANDARD_STAGES.map((s) => s.name)} />
            </div>
            {journeyCards.length > 0 && (
              <div className="mt-6">
                <JourneyCards journeys={journeyCards} />
                {journeyCards.length > 1 && <p className="mt-1 text-center text-xs font-medium text-slate-500 sm:hidden">Swipe for all {journeyCards.length} country journeys →</p>}
              </div>
            )}
            <div className="mt-4 flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {otherJourneys.length > 0 && <span className="font-semibold text-navy-900">Still deciding, or leaving home?</span>}
                {otherJourneys.map((j) => (
                  <Link key={j.slug} href={`/guides/${j.slug}/`} className="rounded-full border border-slate-200 px-3 py-1.5 font-medium text-navy-900 transition hover:border-orange-300 hover:text-orange-700">
                    {j.name}
                  </Link>
                ))}
              </div>
              <Link href="/my-move-plan/" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-navy-700">
                <ClipboardCheck className="h-4 w-4" aria-hidden /> Build my move plan
              </Link>
            </div>
          </Container>
        </section>
      )}

      {/* TOPIC SERIES: the same guides by subject, whatever the country */}
      {topics.length > 0 && (
        <section id="topics" className="mt-12 scroll-mt-24 bg-linear-to-b from-sky-50/70 to-transparent pb-2 pt-10 sm:mt-24 sm:pt-20">
          <Container>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:mb-8">
              <div className="max-w-2xl">
                <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Explore topic series</div>
                <h2 className="mt-2 text-[1.75rem] font-bold leading-tight text-navy-950 sm:text-[2.6rem]">Go deep on one subject</h2>
                <p className="mt-3 text-slate-700">Costs, housing, jobs, money, schools and daily life, compared across countries<span className="max-sm:hidden"> and grouped into series you can read in order</span>.</p>
              </div>
              <Link href="/guides/#topics" className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-orange-700">
                All topic series <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <TopicTiles topics={topics} />
            {countries.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-1.5 text-sm sm:mt-8 sm:gap-2">
                <span className="font-semibold text-navy-900 max-sm:w-full max-sm:text-xs max-sm:uppercase max-sm:tracking-[0.12em] max-sm:text-slate-500">Country and city cost data:</span>
                {countries.slice(0, 8).map((c) => (
                  <Link key={c.slug} href={`/countries/${c.slug}/`} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 font-medium text-navy-900 transition hover:border-orange-300 hover:text-orange-700">
                    {COUNTRY_SHORT[c.slug] ?? c.name}
                  </Link>
                ))}
                <Link href="/countries/" className="px-2 font-semibold text-navy-700 hover:text-orange-700">All destinations →</Link>
              </div>
            )}
          </Container>
        </section>
      )}

      {/* Fallback while no journeys are live: the destinations grid. */}
      {!series.length && countries.length > 0 && (
        <Container className="pt-14 sm:pt-20">
          <Heading title="Explore relocation destinations" href="/countries/" link="View all destinations" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {countries.slice(0, 6).map((c) => (
              <Link key={c.slug} href={`/countries/${c.slug}/`} className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgb(2_30_57/0.3)]">
                <Photo image={images[`country:${c.slug}`]} label={COUNTRY_SHORT[c.slug] ?? c.name} className="aspect-[4/3]" sizes="(min-width: 1024px) 190px, (min-width: 640px) 33vw, 50vw" />
                <div className="p-3 sm:p-4">
                  <div className="font-display text-lg font-bold text-navy-950">{COUNTRY_SHORT[c.slug] ?? c.name}</div>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      )}

      {/* MOST READ THIS WEEK: from the site's own daily view counts. Shown only once there are reads to count. */}
      {popular.length >= 3 && (
        <Container className="pt-12 sm:pt-20">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Most read this week</div>
          <h2 className="mt-2 text-[1.75rem] font-bold leading-tight text-navy-950 sm:text-[2.6rem]">What other movers are reading</h2>
          <ol className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
            {popular.map((g, i) => (
              <li key={g.id} className="border-b border-slate-200">
                <Link href={g.href} className="group flex items-start gap-4 py-4">
                  <span className="w-8 shrink-0 font-display text-4xl font-bold leading-none text-orange-500/80">{i + 1}</span>
                  <span>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">{g.label}</span>
                    <span className="mt-1 block font-display text-lg font-semibold leading-snug text-navy-900 group-hover:text-orange-700">{g.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Container>
      )}

      {/* TOOLS */}
      <Container className="pt-10 sm:pt-20">
        <div className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-[2rem] bg-linear-to-br from-orange-50 via-amber-50/60 to-sky-50 p-5 sm:p-8 lg:grid-cols-[1fr_1.15fr] lg:p-10">
          <Link href="/tools/where-should-i-move-quiz/" className="group order-last block rounded-2xl max-sm:hidden lg:order-first border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-28px_rgb(2_30_57/0.45)] sm:p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-orange-700">
              <Compass className="h-4 w-4" aria-hidden /> Where should I move? quiz
            </div>
            <div className="font-display mt-2 text-xl font-bold text-navy-950">Not sure where to go yet?</div>
            <ol className="mt-4 space-y-2.5 text-sm text-slate-700">
              {["Your work, budget and family", "The climate, language and life you want", "Ten countries ranked, with the reasons"].map((t, i) => (
                <li key={t} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition group-hover:bg-navy-700">
              Find my countries <ArrowRight className="h-4 w-4" aria-hidden />
            </span>
          </Link>
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Relocation tools</div>
            <h2 className="mt-2 text-[1.75rem] font-bold leading-tight text-navy-950 sm:text-4xl">Plan your move with real numbers</h2>
            <p className="mt-3 text-slate-700">Find the country that fits, the visa you could use, the rent you can afford and what the move will cost. Every assumption is shown.</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-3 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
              {tools.map(({ href, icon: Icon, label, only }) => (
                <Link key={href} href={href} className={`${only ?? ""} flex flex-col items-center gap-2 rounded-2xl border border-white bg-white/90 px-2 py-4 text-center text-sm font-semibold leading-tight text-navy-900 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200`}>
                  <Icon className="h-7 w-7 text-orange-600" aria-hidden /> {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </Container>

      {/* SERVICES */}
      {services.length > 0 && (
        <Container className="pt-10 sm:pt-20">
          <Heading title="Find trusted relocation services" href="/services/" link="View all services" />
          <div className={`no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 ${services.length === 6 ? "lg:grid-cols-6" : services.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
            {services.map((s) => {
              const Icon = SERVICE_ICONS[s.key] ?? Truck;
              return (
                <Link key={s.key} href="/services/" className="group w-[42%] shrink-0 snap-start overflow-hidden rounded-2xl border sm:w-auto border-slate-200/80 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgb(2_30_57/0.3)]">
                  <Photo image={s.image} icon={Icon} className="aspect-[16/10]" sizes="(min-width: 1024px) 190px, (min-width: 640px) 33vw, 50vw" />
                  <div className="p-3 sm:p-4">
                    <div className="flex items-center gap-2 font-display font-bold leading-tight text-navy-950">
                      <Icon className="h-5 w-5 shrink-0 text-orange-600" aria-hidden /> {s.label}
                    </div>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-snug text-slate-600">{s.blurb}</p>
                    <div className="mt-2 text-xs font-semibold text-navy-700">{plural(s.n, "provider")} checked</div>
                  </div>
                </Link>
              );
            })}
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
            <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
            Every listing is checked on the official register where the law requires a license, and paid or affiliate listings are always labeled.
          </p>
        </Container>
      )}


      {/* EMAIL SIGN-UP */}
      <section className="mt-12 sm:mt-20">
        <div className="grid grid-cols-1 overflow-hidden bg-navy-950 text-white lg:grid-cols-[minmax(0,28rem)_1fr]">
          <div className="relative hidden min-h-64 lg:block">
            {images.newsletter ? (
              <Image src={images.newsletter.url} alt={images.newsletter.alt} fill sizes="28rem" className="object-cover" />
            ) : (
              <div aria-hidden className="absolute inset-0">
                <div className="bg-grid absolute inset-0" />
                <div className="absolute -bottom-40 -left-20 h-[30rem] w-[30rem] bg-[radial-gradient(closest-side,rgb(234_88_12/0.4),transparent)]" />
                <Image src="/brand/plantorelocate-emblem.svg" alt="" width={160} height={133} className="absolute left-1/2 top-1/2 w-36 -translate-x-1/2 -translate-y-1/2" />
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 gap-8 px-5 py-10 sm:px-10 sm:py-12 md:grid-cols-[1.4fr_1fr] md:items-center lg:px-14">
            <div>
              <h2 className="text-[1.75rem] font-bold leading-tight sm:text-3xl">Get the Relocation Planner</h2>
              <p className="mt-2 text-slate-300">Sign up and get our 11-page printable moving workbook straight away, then new guides, country updates and changes to the costs we track, now and then. Never daily.</p>
              <div className="mt-6 max-w-lg">
                <UpdatesForm dark formId="home-updates" label="Your email address" />
              </div>
            </div>
            <ul className="space-y-3 text-sm text-slate-200 max-sm:hidden">
              {["The 11-page Relocation Planner (PDF)", "New relocation guides", "Country and policy updates", "New tools and checklists"].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* NUMBERS: live counts from the database, never targets */}
      {stats.length > 0 && (
        <Container className="py-10 sm:py-12">
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-6 lg:grid-cols-4">
            {stats.map(({ icon: Icon, value, label }) => (
              <div key={label} className="flex items-center gap-3">
                <Icon className="h-7 w-7 shrink-0 text-navy-700 sm:h-9 sm:w-9" strokeWidth={1.5} aria-hidden />
                <div>
                  <div className="font-display text-2xl font-bold text-navy-950">{value.toLocaleString("en-US")}</div>
                  <div className="text-sm leading-snug text-slate-600">{label}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-slate-500">
            Every figure is dated and linked to its source. <Link href="/methodology/" className="underline">How we research</Link>
          </p>
        </Container>
      )}

      {/* QUICK VISUAL STORIES: Web Stories, last thing before the footer. */}
      {stories.length >= 4 && (
        <Container className="pb-12 sm:pb-16">
          <StoryViewer />
          <div>
            <div className="mb-3 flex items-center justify-between gap-4">
              <h3 className="text-lg font-bold text-navy-950 sm:text-xl">Quick visual stories</h3>
              <a href="/stories/" className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-orange-700">
                See all <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
            <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
              {stories.map((a) => (
                // A plain link: stories are standalone pages outside this app.
                <a key={a.id} href={storyPath(a)} data-story className="group relative block aspect-[3/4] w-36 shrink-0 snap-start overflow-hidden rounded-2xl bg-navy-900 ring-2 ring-orange-500/80 ring-offset-2 sm:w-44">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${a.featuredImage!.url}?w=384&ar=3x4`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <span aria-hidden className="absolute inset-0 bg-linear-to-b from-navy-950/0 via-navy-950/60 via-45% to-navy-950/95" />
                  <span className="absolute inset-x-2.5 bottom-2.5 line-clamp-4 text-[0.8rem] font-bold leading-snug text-white [text-shadow:0_1px_8px_rgb(2_16_31/0.7)]">{a.title}</span>
                </a>
              ))}
            </div>
          </div>
        </Container>
      )}

      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") }} />
    </>
  );
}

function Heading({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <h2 className="text-2xl font-bold text-navy-950 sm:text-3xl">{title}</h2>
      {link && (
        <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-orange-700">
          {link} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** A photo chosen in admin, or a branded panel until one is added. */
function Photo({ image, label, icon: Icon, className, sizes }: { image: CardImage; label?: string; icon?: LucideIcon; className: string; sizes: string }) {
  return (
    <div className={`relative overflow-hidden bg-sky-50 ${className}`}>
      {image ? (
        <Image src={image.url} alt={image.alt} fill sizes={sizes} className="object-cover transition duration-500 group-hover:scale-[1.04]" />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-linear-to-br from-sky-100 via-white to-orange-100">
          <div className="bg-grid absolute inset-0 opacity-40" />
          {Icon ? (
            <Icon className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-orange-600/80" strokeWidth={1.5} />
          ) : (
            <span className="font-display absolute inset-x-0 top-1/2 -translate-y-1/2 truncate px-3 text-center text-2xl font-bold leading-none text-navy-900/15">{label}</span>
          )}
        </div>
      )}
    </div>
  );
}

function FloatChip({ className, delay, icon: Icon, title, text }: { className: string; delay: number; icon: LucideIcon; title: string; text: string }) {
  return (
    <div className={`animate-rise absolute ${className}`} style={{ animationDelay: `${delay}s` }}>
      <div className="animate-float flex items-center gap-3 rounded-2xl border border-white/80 bg-white/95 py-2.5 pl-2.5 pr-4 shadow-[0_20px_45px_-18px_rgb(2_30_57/0.5)]" style={{ animationDelay: `${delay * 3}s` }}>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-orange-500 to-amber-400 shadow-[0_6px_14px_-4px_rgb(249_115_22/0.7)]">
          <Icon className="h-4 w-4 text-white" />
        </div>
        <div>
          <div className="text-sm font-semibold text-navy-950">{title}</div>
          <div className="text-xs text-slate-500">{text}</div>
        </div>
      </div>
    </div>
  );
}

/** Destinations shown circling the hero emblem (the site's main markets). */
const ORBIT_PINS = ["New York", "Toronto", "London", "Dubai"];
