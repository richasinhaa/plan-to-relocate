import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { liveClusters } from "@/lib/clusters";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Relocation guide series: step-by-step guides by move",
  description: "Our relocation guides grouped into series you can read in order: moving to the USA or Canada, Americans moving abroad, renting abroad, salaries by city and more.",
  path: "/guides/",
});

export default async function GuidesIndex() {
  const clusters = await liveClusters();
  if (!clusters.length) notFound();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Guide series", path: "/guides/" }]} />
      <PageHeader title="Relocation guide series" intro="Each series covers one kind of move from start to finish, in the order you'll need it. Pick the one that matches yours." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {clusters.map((c) => (
          <Link key={c.slug} href={`/guides/${c.slug}/`} className="group flex flex-col rounded-3xl border border-slate-200/80 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-20px_rgb(2_30_57/0.35)]">
            <div className="text-xs font-semibold text-orange-700">{c.count} guides</div>
            <div className="font-display mt-1 text-xl font-semibold text-navy-900">{c.name}</div>
            <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600">{c.metaDescription}</p>
            <ArrowRight className="mt-4 h-5 w-5 text-orange-600 transition group-hover:translate-x-1" aria-hidden />
          </Link>
        ))}
      </div>
    </Container>
  );
}
