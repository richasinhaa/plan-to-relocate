import { StoryViewer } from "@/components/story-viewer";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { pillarInfo } from "@/lib/site";
import { storyGuides, storyPath } from "@/lib/stories";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Moving abroad in quick visual stories",
    description: "Tap-through stories with the key points from our relocation guides: visas, costs, renting, money and settling in, each linking to the full guide.",
    path: "/stories/",
  });
}

export default async function Stories() {
  const guides = await storyGuides();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Stories", path: "/stories/" }]} />
      <PageHeader title="Moving abroad in quick visual stories" intro="The key points from our guides, one tap at a time. Each story ends with a link to the full guide." />
      {guides.length === 0 ? (
        <p className="text-slate-600">Stories are on their way.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {guides.map((a) => (
            // A plain link: stories are standalone pages, not part of this app's navigation.
            <a key={a.id} href={storyPath(a)} data-story className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-navy-900 shadow-[0_18px_40px_-24px_rgb(2_30_57/0.6)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${a.featuredImage!.url}?w=384&ar=3x4`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <span aria-hidden className="absolute inset-0 bg-linear-to-b from-navy-950/0 via-navy-950/60 via-45% to-navy-950/95" />
              <span className="absolute left-3 top-3 rounded-full bg-orange-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">{pillarInfo(a.pillar).short}</span>
              <span className="absolute inset-x-3 bottom-3 text-sm font-bold leading-snug text-white [text-shadow:0_1px_8px_rgb(2_16_31/0.7)]">{a.title}</span>
            </a>
          ))}
        </div>
      )}
      <StoryViewer />
    </Container>
  );
}
