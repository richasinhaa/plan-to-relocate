import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { JourneyCards, PhaseTrack, TopicTiles } from "@/components/home/explore";
import { CLUSTERS, STANDARD_STAGES, liveClusters, liveJourneys, liveTopics } from "@/lib/clusters";
import { JOURNEY_GROUPS } from "@/lib/journey-label";
import { homeImages } from "@/lib/home-images";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Relocation journeys and topic series: plan, prepare, move and build a life abroad",
  description: "Country journeys for moving to the USA, Canada, the UK, Europe, Dubai, Australia or Singapore, each in seven stages, plus topic series on costs, housing, jobs, money, schools and daily life.",
  path: "/guides/",
});

/** Explore: country journeys first, then topic series, then journeys for people still deciding or leaving home. */
export default async function GuidesIndex() {
  const [clusters, journeys, topics, images] = await Promise.all([liveClusters(), liveJourneys(), liveTopics(), homeImages()]);
  if (!clusters.length) notFound();
  const country = journeys
    .filter((j) => j.kind === "destination")
    .map((j) => ({ ...j, image: images[`country:${CLUSTERS.find((c) => c.slug === j.slug)?.countries?.[0]}`] ?? null }));
  const others = clusters.filter((c) => c.kind !== "destination");
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Journeys", path: "/guides/" }]} />
      <PageHeader
        title="Relocation journeys and topic series"
        intro="Follow a country journey through seven stages, from deciding if it's right for you to building a life there, or go deep on one subject with a topic series. Every guide also stands on its own."
      />

      {country.length > 0 && (
        <section aria-labelledby="j-destination" className="mb-14">
          <h2 id="j-destination" className="mb-4 text-xl font-bold text-navy-950 sm:text-2xl">{JOURNEY_GROUPS.destination}</h2>
          <PhaseTrack stages={STANDARD_STAGES.map((s) => s.name)} />
          <div className="mt-5">
            <JourneyCards journeys={country} />
          </div>
        </section>
      )}

      {topics.length > 0 && (
        <section id="topics" aria-labelledby="j-topics" className="mb-14 scroll-mt-28">
          <h2 id="j-topics" className="mb-1 text-xl font-bold text-navy-950 sm:text-2xl">Topic series</h2>
          <p className="mb-4 text-slate-600">One subject across countries, grouped into series.</p>
          <TopicTiles topics={topics} />
        </section>
      )}

      {others.length > 0 && (
        <section aria-labelledby="j-other" className="mb-14">
          <h2 id="j-other" className="mb-4 text-xl font-bold text-navy-950 sm:text-2xl">Still deciding, or leaving home</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((c) => (
              <Link key={c.slug} href={`/guides/${c.slug}/`} className="group flex flex-col rounded-3xl border border-slate-200/80 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-20px_rgb(2_30_57/0.35)]">
                <div className="text-xs font-semibold text-orange-700">{JOURNEY_GROUPS[c.kind]} · {c.count} guides</div>
                <div className="font-display mt-1 text-xl font-semibold text-navy-900">{c.name}</div>
                <ol className="mt-3 flex-1 space-y-1 text-sm text-slate-600">
                  {c.stages.map((st, i) => (
                    <li key={st.name} className="flex gap-2">
                      <span className="font-semibold text-navy-700">{i + 1}.</span> {st.name}
                    </li>
                  ))}
                </ol>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-orange-700">
                  Open this journey <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Link href="/my-move-plan/" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-navy-900 p-5 text-white transition hover:bg-navy-800 sm:p-6">
        <span>
          <span className="block font-display text-lg font-bold">Moving soon? Build your own plan</span>
          <span className="block text-sm text-slate-300">Four questions turn your country journey into a plan by month, with progress you can tick off.</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold">
          Build my move plan <ArrowRight className="h-4 w-4" aria-hidden />
        </span>
      </Link>
    </Container>
  );
}
