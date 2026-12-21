import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { Prose } from "@/components/prose";
import { formatDate } from "@/lib/format";
import { staticPage } from "@/content/pages";
import { staticMetadata } from "../_components/static-page";
import { ContactForm } from "./contact-form";

export const metadata = staticMetadata("contact");

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string; page?: string }> }) {
  const { topic, page } = await searchParams;
  const p = staticPage("contact")!;
  return (
    <Container>
      <Breadcrumbs items={[{ name: p.title, path: "/contact/" }]} />
      <PageHeader title={p.title} intro={p.description} meta={<span>Last updated {formatDate(p.updated)}</span>} />
      <div className="grid gap-10 pb-16 lg:grid-cols-[1.4fr_1fr]">
        <ContactForm topic={topic} page={page} />
        <Prose markdown={p.body} />
      </div>
    </Container>
  );
}
