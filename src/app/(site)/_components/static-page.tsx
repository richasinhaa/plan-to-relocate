import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { Prose } from "@/components/prose";
import { getSettings } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { staticPage } from "@/content/pages";
import { pageMetadata } from "@/lib/seo";

export function staticMetadata(slug: string) {
  const p = staticPage(slug)!;
  return pageMetadata({ title: p.title, description: p.description, path: `/${slug}/` });
}

export async function StaticPageView({ slug }: { slug: string }) {
  const p = staticPage(slug)!;
  const { contactEmail } = await getSettings();
  return (
    <Container>
      <Breadcrumbs items={[{ name: p.title, path: `/${slug}/` }]} />
      <PageHeader title={p.title} meta={<span>Last updated {formatDate(p.updated)}</span>} />
      <Prose markdown={p.body.replaceAll("{{email}}", contactEmail)} />
    </Container>
  );
}
