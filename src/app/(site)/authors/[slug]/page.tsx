import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, Container, PageHeader } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { prisma } from "@/lib/db";
import { notFoundOrRedirect } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, pillarInfo } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await prisma.author.findUnique({ where: { slug } });
  if (!a) return {};
  return pageMetadata({ title: `${a.name}, ${a.role}`, description: a.bio.slice(0, 155), path: `/authors/${slug}/` });
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params;
  const a = await prisma.author.findUnique({
    where: { slug },
    include: {
      written: { where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { id: true, slug: true, pillar: true, title: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } } },
      // Articles edited but not written by this person (the founder edits the team's articles).
      reviewed: { where: { status: "PUBLISHED", NOT: { author: { slug } } }, orderBy: { publishedAt: "desc" }, take: 24, select: { id: true, slug: true, pillar: true, title: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } } },
    },
  });
  if (!a) return notFoundOrRedirect(`/authors/${slug}/`);
  const photo = a.photoId ? await prisma.media.findUnique({ where: { id: a.photoId }, select: { url: true } }) : null;
  const links = (a.links ?? {}) as Record<string, string>;
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Authors", path: "/authors/" }, { name: a.name, path: `/authors/${a.slug}/` }]} />
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${photo.url}?w=320&ar=1x1`} alt={a.name} width={128} height={128} className="mb-4 h-28 w-28 rounded-full object-cover shadow-sm sm:h-32 sm:w-32" />
      )}
      <PageHeader title={a.name} intro={a.role} />
      <div className="prose-ptr">
        <p>{a.bio}</p>
        {a.credentials && <p><strong>Background:</strong> {a.credentials}</p>}
        {a.expertise.length > 0 && <p><strong>Focus areas:</strong> {a.expertise.join(", ")}</p>}
      </div>
      {Object.keys(links).length > 0 && (
        <ul className="mt-4 flex gap-4 text-sm">
          {Object.entries(links).map(([k, v]) => (
            <li key={k}>
              <a href={v} target="_blank" rel="noopener me" className="font-semibold text-orange-700 underline">{k}</a>
            </li>
          ))}
        </ul>
      )}
      {a.written.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-bold">Articles by {a.name}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {a.written.map((w) => (
              <ArticleCard key={w.id} href={`/${pillarInfo(w.pillar).slug}/${w.slug}/`} title={w.title} eyebrow={pillarInfo(w.pillar).short} image={w.featuredImage} />
            ))}
          </div>
        </section>
      )}
      {a.reviewed.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-bold">Recently edited by {a.name}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {a.reviewed.map((w) => (
              <ArticleCard key={w.id} href={`/${pillarInfo(w.pillar).slug}/${w.slug}/`} title={w.title} eyebrow={pillarInfo(w.pillar).short} image={w.featuredImage} />
            ))}
          </div>
        </section>
      )}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          mainEntity: { "@type": a.isTeam ? "Organization" : "Person", name: a.name, ...(a.isTeam ? {} : { jobTitle: a.role }), description: a.bio, url: absoluteUrl(`/authors/${a.slug}/`), sameAs: Object.values(links), ...(photo ? { image: absoluteUrl(photo.url) } : {}) },
        }}
      />
    </Container>
  );
}
