import { AdminPage, Button, Checkbox, Field, Flash, Panel, TextArea } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { MIN_ARTICLES_FOR_HUB, PILLARS } from "@/lib/site";
import { saveSection } from "../misc-actions";

export default async function Sections({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const [hubs, counts] = await Promise.all([
    prisma.pillarHub.findMany(),
    prisma.article.groupBy({ by: ["pillar"], where: { status: "PUBLISHED" }, _count: { _all: true } }),
  ]);
  return (
    <AdminPage title="Sections" intro={`A section appears in the menu once it has ${MIN_ARTICLES_FOR_HUB === 1 ? "a published article" : `${MIN_ARTICLES_FOR_HUB}+ published articles`}. It opens by itself when you publish the first one.`}>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <div className="space-y-4">
        {PILLARS.map((p) => {
          const hub = hubs.find((h) => h.pillar === p.pillar);
          const n = counts.find((c) => c.pillar === p.pillar)?._count._all ?? 0;
          return (
            <details key={p.pillar} className="rounded-2xl border border-slate-200 bg-white">
              <summary className="cursor-pointer p-5 font-semibold">
                {p.title} <span className="ml-2 text-sm font-normal text-slate-500">/{p.slug}/ · {n} published · {hub?.published ? "live" : "hidden"}</span>
              </summary>
              <Panel className="m-5 mt-0 border-0 p-0">
                <form action={saveSection} className="space-y-4">
                  <input type="hidden" name="pillar" value={p.pillar} />
                  <Field label="Title" name="title" defaultValue={hub?.title ?? p.title} />
                  <TextArea label="Intro (Markdown, original)" name="intro" defaultValue={hub?.intro} rows={5} mono />
                  <Field label="Meta title" name="metaTitle" defaultValue={hub?.metaTitle} maxLength={60} />
                  <TextArea label="Meta description" name="metaDescription" defaultValue={hub?.metaDescription ?? p.description} rows={2} />
                  <Checkbox label="Published (show in menu)" name="published" defaultChecked={hub?.published} />
                  <Button>Save section</Button>
                </form>
              </Panel>
            </details>
          );
        })}
      </div>
    </AdminPage>
  );
}
