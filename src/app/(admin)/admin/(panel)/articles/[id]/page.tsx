import Image from "next/image";
import { UploadForm } from "@/components/admin/media-upload";
import Link from "next/link";
import clsx from "clsx";
import { notFound } from "next/navigation";
import { AdminPage, Button, Checkbox, Field, Flash, Panel, Select, StatusPill, TextArea } from "@/components/admin/ui";
import { RowsEditor } from "@/components/admin/rows-editor";
import { prisma } from "@/lib/db";
import { currentUser, can } from "@/lib/auth";
import { countInternalLinks } from "@/lib/admin";
import { MIN_ARTICLE_WORDS, PILLARS, pillarInfo } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { markReviewed, saveArticle, transitionArticle } from "../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export default async function EditArticle({ params, searchParams }: Props) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const user = (await currentUser())!;
  const isNew = id === "new";
  const a = isNew
    ? null
    : await prisma.article.findUnique({ where: { id }, include: { sources: true, keyword: true, cities: true, countries: true } });
  if (!isNew && !a) notFound();
  const [authors, cities, countries, media] = await Promise.all([
    prisma.author.findMany({ orderBy: { name: "asc" } }),
    prisma.city.findMany({ orderBy: { name: "asc" } }),
    prisma.country.findMany({ orderBy: { name: "asc" } }),
    prisma.media.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, url: true, alt: true, width: true, height: true } }),
  ]);
  const featured = media.find((m) => m.id === a?.featuredImageId);
  const authorOptions = [{ value: "", label: "–" }, ...authors.map((x) => ({ value: x.id, label: x.name }))];
  const faqs = (Array.isArray(a?.faqs) ? a!.faqs : []) as { q: string; a: string }[];
  const links = a ? countInternalLinks(a.body) : 0;
  const words = a ? a.body.split(/\s+/).filter(Boolean).length : 0;
  const publicUrl = a ? `/${pillarInfo(a.pillar).slug}/${a.slug}/` : null;

  // Points the writer flagged in the brief ("FACT-CHECK FIRST" list).
  const checkNotes: string[] = [];
  if (a?.brief) {
    const lines = a.brief.split("\n");
    const start = lines.findIndex((l) => l.startsWith("FACT-CHECK FIRST") || l === "Notes:");
    if (start >= 0) for (const l of lines.slice(start + 1)) { if (!l.startsWith("- ")) break; checkNotes.push(l.slice(2)); }
  }

  const transitions: { key: string; label: string; show: boolean }[] = a
    ? [
        { key: "submit", label: "Submit for review", show: ["DRAFT", "NEEDS_REVIEW"].includes(a.status) && !can.publish(user.role) },
        { key: "factcheck", label: "Mark fact-checked", show: a.status === "IN_REVIEW" && can.review(user.role) },
        { key: "return", label: "Return to writer", show: ["IN_REVIEW", "FACT_CHECKED"].includes(a.status) && can.review(user.role) },
        { key: "publish", label: "Publish now", show: !["PUBLISHED", "ARCHIVED"].includes(a.status) && can.publish(user.role) },
        { key: "unpublish", label: "Unpublish", show: a.status === "PUBLISHED" && can.publish(user.role) },
        { key: "archive", label: "Archive", show: a.status !== "ARCHIVED" && can.publish(user.role) },
      ]
    : [];

  return (
    <AdminPage
      title={isNew ? "New article" : a!.title}
      intro={
        a && (
          <span className="flex flex-wrap items-center gap-2">
            <StatusPill status={a.status} />
            {a.status === "PUBLISHED" && publicUrl && <Link href={publicUrl} target="_blank" className="underline">{publicUrl}</Link>}
            {a.reviewBy && <span>Review by {formatDate(a.reviewBy)}</span>}
            <Link href={`/admin/articles/${a.id}/preview/`} className="font-semibold underline">Preview</Link>
          </span>
        )
      }
    >
      <Flash message={ok} />
      <Flash message={error} tone="error" />

      {a && (
        <Panel className="mb-6" title="Workflow">
          <form action={transitionArticle} className="flex flex-wrap gap-2">
            <input type="hidden" name="id" value={a.id} />
            {transitions.filter((t) => t.show).map((t) => (
              <Button key={t.key} name="transition" value={t.key} variant={t.key === "publish" ? "primary" : t.key === "archive" ? "danger" : "secondary"}>
                {t.label}
              </Button>
            ))}
            {a.status === "PUBLISHED" && can.review(user.role) && (
              <Button variant="secondary" formAction={markReviewed}>Mark reviewed today</Button>
            )}
          </form>
          <p className="mt-3 text-xs text-slate-500">
            Draft → Published in one click once you have ticked the fact-check box. Publishing also needs a featured image, a primary keyword, meta title (≤60) and description (≤155), 3+ sources (2+ official),
            at least 3 internal links (currently {links}) and at least {MIN_ARTICLE_WORDS} words (currently {words}). If no author or reviewer is chosen, the
            byline is &ldquo;PlanToRelocate Editorial Team&rdquo;. A section goes live by itself once it has enough published articles.
          </p>
        </Panel>
      )}

      <form action={saveArticle} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {a && <input type="hidden" name="id" value={a.id} />}
        <div className="space-y-6">
          {a && (
            <Panel title="Fact-check before publishing" className={a.factCheckedAt ? "border-emerald-200 bg-emerald-50/40" : "border-amber-300 bg-amber-50/50"}>
              {checkNotes.length > 0 && (
                <>
                  <p className="text-sm font-medium text-slate-700">{a.factCheckedAt ? "Notes from the fact-check:" : "Not yet verified. Points the writer flagged:"}</p>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                    {checkNotes.map((n, i) => <li key={i}>{n}</li>)}
                  </ul>
                </>
              )}
              <p className={clsx("text-sm text-slate-700", checkNotes.length > 0 && "mt-4")}>
                Also: open each source and confirm every figure, date and currency matches it; check nothing has changed since the source was accessed;
                make sure the featured image is your own or properly licensed.
              </p>
              <div className="mt-4">
                {can.review(user.role) ? (
                  <Checkbox
                    label="Fact-check confirmed: every figure matches its source"
                    name="factChecked"
                    defaultChecked={Boolean(a.factCheckedAt)}
                    hint={a.factCheckedAt ? `Confirmed by ${a.factCheckedBy ?? "an editor"} on ${formatDate(a.factCheckedAt)}. Untick if you change any figures and need to re-check.` : "Required before the article can be published."}
                  />
                ) : (
                  <p className="text-xs text-slate-500">An editor or admin confirms the fact-check.</p>
                )}
              </div>
            </Panel>
          )}
          <Panel>
            <div className="space-y-4">
              <Field label="Title" name="title" defaultValue={a?.title} required />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select label="Section" name="pillar" defaultValue={a?.pillar ?? "COST_OF_LIVING"} options={PILLARS.map((p) => ({ value: p.pillar, label: p.title }))} />
                <Field label="Slug" name="slug" defaultValue={a?.slug} hint="Leave empty to create from the title. Changing it on a published article adds a 301 redirect." />
              </div>
              <TextArea
                label="Writing brief (internal, never published)"
                name="brief"
                defaultValue={a?.brief}
                rows={a?.brief ? 10 : 3}
                mono
                hint="The angle, sources to use and pages to link. Comes from the content roadmap."
              />
              <TextArea label="Key takeaways (Markdown bullets)" name="summary" defaultValue={a?.summary} rows={4} />
              <TextArea
                label="Body (Markdown)"
                name="body"
                defaultValue={a?.body}
                rows={28}
                mono
                hint="Use ## for section headings. Link to other pages with [text](/cities/london/). Raw HTML is not allowed."
              />
            </div>
          </Panel>
          <Panel title="Sources">
            <RowsEditor
              name="sources"
              addLabel="Add source"
              initial={(a?.sources ?? []).map((s) => ({ title: s.title, publisher: s.publisher, url: s.url, sourceType: s.sourceType, accessedOn: s.accessedOn.toISOString().slice(0, 10) }))}
              columns={[
                { key: "title", label: "Title" },
                { key: "publisher", label: "Publisher" },
                { key: "url", label: "URL", type: "url" },
                { key: "sourceType", label: "Type", type: "select", width: "w-36", options: [{ value: "OFFICIAL", label: "Official" }, { value: "THIRD_PARTY", label: "Estimate" }, { value: "OWN_RESEARCH", label: "Own research" }] },
                { key: "accessedOn", label: "Accessed", type: "date", width: "w-40" },
              ]}
            />
          </Panel>
          <Panel title="FAQs (optional)">
            <RowsEditor name="faqs" addLabel="Add question" initial={faqs} columns={[{ key: "q", label: "Question", width: "w-full" }, { key: "a", label: "Answer", type: "textarea", width: "w-full" }]} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="SEO">
            <div className="space-y-4">
              <Field label="Primary keyword" name="primaryKeyword" defaultValue={a?.keyword?.keyword} hint="Each keyword can belong to one page only." />
              <Field label="Secondary keywords" name="secondaryKeywords" defaultValue={a?.keyword?.secondary.join(", ")} hint="Comma-separated." />
              <Select label="Target market" name="market" defaultValue={a?.keyword?.market ?? "GLOBAL"} options={["GLOBAL", "GB", "US", "CA", "AU", "AE", "IE", "NL", "SG", "PT"].map((m) => ({ value: m, label: m }))} />
              <Field label="Meta title" name="metaTitle" defaultValue={a?.metaTitle} maxLength={60} hint="Up to 60 characters." />
              <TextArea label="Meta description" name="metaDescription" defaultValue={a?.metaDescription} rows={3} hint="Up to 155 characters." />
              <Checkbox label="Hide from search engines (noindex)" name="noindex" defaultChecked={a?.noindex} />
            </div>
          </Panel>
          <Panel title="Featured image">
            <div className="space-y-3">
              {featured ? (
                <Image src={featured.url} alt={featured.alt} width={featured.width} height={featured.height} className="aspect-[16/9] w-full rounded-lg object-cover" />
              ) : (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">No image yet. Required before publishing.</p>
              )}
              <Select
                label="Choose from the media library"
                name="featuredImageId"
                defaultValue={a?.featuredImageId}
                options={[{ value: "", label: "– none –" }, ...media.map((m) => ({ value: m.id, label: m.alt.slice(0, 70) }))]}
              />
              <p className="text-xs text-slate-500">Or upload a new image at the bottom of this page.</p>
            </div>
          </Panel>
          <Panel title="People">
            <div className="space-y-4">
              <Select label="Author" name="authorId" defaultValue={a?.authorId} options={authorOptions} />
              <Select label="Reviewer" name="reviewerId" defaultValue={a?.reviewerId} options={authorOptions} />
              {authors.length === 0 && <p className="text-xs text-amber-700">Add author profiles under Authors first.</p>}
            </div>
          </Panel>
          <Panel title="Places">
            <div className="max-h-56 space-y-1 overflow-y-auto text-sm">
              {cities.map((c) => (
                <label key={c.id} className="flex items-center gap-2">
                  <input type="checkbox" name="cityIds" value={c.id} defaultChecked={a?.cities.some((x) => x.id === c.id)} /> {c.name}
                </label>
              ))}
            </div>
            <div className="mt-3 max-h-56 space-y-1 overflow-y-auto border-t border-slate-100 pt-3 text-sm">
              {countries.map((c) => (
                <label key={c.id} className="flex items-center gap-2">
                  <input type="checkbox" name="countryIds" value={c.id} defaultChecked={a?.countries.some((x) => x.id === c.id)} /> {c.name}
                </label>
              ))}
            </div>
          </Panel>
          <Panel title="Options">
            <div className="space-y-3">
              <Checkbox label="Contains immigration or visa information" name="hasImmigrationInfo" defaultChecked={a?.hasImmigrationInfo} hint="Adds the official-source disclaimer and a monthly review date." />
              <Checkbox label="No ads on this page" name="adsDisabled" defaultChecked={a?.adsDisabled} />
              {a?.status === "PUBLISHED" && <Checkbox label="Substantive update" name="substantive" hint="Changes the public 'Last updated' date." />}
              <Field label="Change note (optional)" name="note" />
            </div>
          </Panel>
          <div className="sticky bottom-4">
            {a && a.status !== "PUBLISHED" && can.publish(user.role) ? (
              <div className="flex flex-wrap gap-2 rounded-2xl bg-white/90 p-2 shadow-lg ring-1 ring-slate-200 backdrop-blur">
                <Button variant="secondary">Save draft</Button>
                <Button name="intent" value="publish">Save and publish</Button>
              </div>
            ) : (
              <Button>Save article</Button>
            )}
          </div>
        </div>
      </form>
      {a && (
        <Panel title="Upload a new featured image" className="mt-6 max-w-3xl">
          <UploadForm returnTo={`/admin/articles/${a.id}/`} defaultAlt={a.title} />
        </Panel>
      )}
    </AdminPage>
  );
}
