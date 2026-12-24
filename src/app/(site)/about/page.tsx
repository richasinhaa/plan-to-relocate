import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { Prose } from "@/components/prose";
import { staticPage } from "@/content/pages";
import { staticMetadata } from "../_components/static-page";
import { Founder } from "./founder";

export const metadata = staticMetadata("about");

export default function Page() {
  const p = staticPage("about")!;
  // The founder's note sits after the opening paragraph, before "What we do".
  const at = p.body.indexOf("## What we do");
  const [intro, rest] = at > 0 ? [p.body.slice(0, at), p.body.slice(at)] : [p.body, ""];
  return (
    <Container>
      <Breadcrumbs items={[{ name: p.title, path: "/about/" }]} />
      <PageHeader title={p.title} />
      <Prose markdown={intro} />
      <Founder />
      {rest && <Prose markdown={rest} />}
    </Container>
  );
}
