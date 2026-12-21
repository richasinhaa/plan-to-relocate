import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, LinkCard, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Our team", description: "Who researches, writes and checks the relocation guides on PlanToRelocate, and how our editorial team works.", path: "/authors/" });

export default async function AuthorsPage() {
  const authors = await prisma.author.findMany({ orderBy: { name: "asc" } });
  if (authors.length === 0) notFound();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Authors", path: "/authors/" }]} />
      <PageHeader title="Our team" intro="The people who research, write and check our guides." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {authors.map((a) => (
          <LinkCard key={a.id} href={`/authors/${a.slug}/`} title={a.name} eyebrow={a.role}>
            {a.bio.slice(0, 160)}
            {a.bio.length > 160 ? "…" : ""}
          </LinkCard>
        ))}
      </div>
      {authors.length === 0 && <p className="text-slate-600">Team profiles will appear here.</p>}
    </Container>
  );
}
