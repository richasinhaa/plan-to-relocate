import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { liveClusters } from "@/lib/clusters";
import { JOURNEY_GROUPS } from "@/lib/journey-label";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Relocation journeys: step-by-step guides for your move abroad",
  description: "Step-by-step relocation journeys: moving to the USA, Canada, the UK, Dubai, Australia or Singapore, or by situation: a job abroad, a family move, money, renting and settling in.",
  path: "/guides/",
});

export default async function GuidesIndex() {
  const clusters = await liveClusters();
  if (!clusters.length) notFound();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Journeys", path: "/guides/" }]} />
      <PageHeader title="Relocation journeys, step by step" intro="Each journey covers one kind of move from start to finish, in the order you'll need it. Choose by where you're moving, or by your situation." />
      <Link href="/my-move-plan/" className="mb-10 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-navy-900 p-5 text-white transition hover:bg-navy-800 sm:p-6">
        <span>
          <span className="block font-display text-lg font-bold">Moving soon? Build your own plan</span>
          <span className="block text-sm text-slate-300">Four questions. We combine the journeys that fit your move into one plan you can tick off.</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold">
          Build my move plan <ArrowRight className="h-4 w-4" aria-hidden />
        </span>
      </Link>
      {(["destination", "situation"] as const).map((kind) => {
        const group = clusters.filter((c) => c.kind === kind);
        if (!group.length) return null;
        return (
          <section key={kind} className="mb-12" aria-labelledby={`j-${kind}`}>
            <h2 id={`j-${kind}`} className="mb-4 text-xl font-bold text-navy-950 sm:text-2xl">{JOURNEY_GROUPS[kind]}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.map((c) => (
                <Link key={c.slug} href={`/guides/${c.slug}/`} className="group flex flex-col rounded-3xl border border-slate-200/80 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-20px_rgb(2_30_57/0.35)]">
                  <div className="text-xs font-semibold text-orange-700">{c.count} guides · {c.stages.length} steps</div>
                  <div className="font-display mt-1 text-xl font-semibold text-navy-900">{c.name}</div>
                  <ol className="mt-3 flex-1 space-y-1 text-sm text-slate-600">
                    {c.stages.map((st, i) => (
                      <li key={st.name} className="flex gap-2">
                        <span className="font-semibold text-navy-700">{i + 1}.</span> {st.name}
                      </li>
                    ))}
                  </ol>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-orange-700">
                    Start this journey <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </Container>
  );
}
