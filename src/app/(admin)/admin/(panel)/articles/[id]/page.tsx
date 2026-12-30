import Image from "next/image";
import { UploadForm } from "@/components/admin/media-upload";
import { CopyButton } from "@/components/admin/copy-button";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPage, Button, Checkbox, Field, Flash, Panel, Select, StatusPill, TextArea } from "@/components/admin/ui";
import { RowsEditor } from "@/components/admin/rows-editor";
import { prisma } from "@/lib/db";
import { currentUser, can } from "@/lib/auth";
import { countInternalLinks } from "@/lib/admin";
import { MIN_ARTICLE_WORDS, PILLARS, pillarInfo } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { keywordHints, keywordProblems } from "@/lib/keyword-checks";
import { cancelSchedule, markReviewed, saveArticle, scheduleArticle, transitionArticle } from "../actions";
import { LocalTime, ScheduleFields } from "@/components/admin/local-time";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export default async function EditArticle({ params, searchParams }: Props) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const user = (await currentUser())!;
  const isNew = id === "new";
  const a = isNew
    ? null
    : await prisma.article.findUnique({ where: { id }, include: { sources: true, keyword: true, cities: true, countries: true, figures: { orderBy: { nextCheck: "asc" } } } });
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
            {a.scheduledAt && a.status !== "PUBLISHED" && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700">Scheduled · <LocalTime iso={a.scheduledAt.toISOString()} /></span>}
            <CopyButton text={a.title} />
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
        <Panel className="mb-6" title="Featured image">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,280px)_1fr]">
            <div className="space-y-3">
              {featured ? (
                <Image src={featured.url} alt={featured.alt} width={featured.width} height={featured.height} className="aspect-[16/9] w-full rounded-lg object-cover" />
              ) : (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">No image yet. Required before publishing.</p>
              )}
            </div>
            <div>
              <UploadForm returnTo={`/admin/articles/${a.id}/`} defaultAlt={a.title} compact />
              <p className="mt-2 text-xs text-slate-500">Uploading reloads this page and sets the image straight away. Save any text changes first.</p>
            </div>
            <div className="md:col-span-2">
              <Select
                form="article-form"
                label="Or pick an image you uploaded before"
                name="featuredImageId"
                defaultValue={a.featuredImageId}
                options={[{ value: "", label: "– none –" }, ...media.map((m) => ({ value: m.id, label: m.alt.slice(0, 70) }))]}
                hint="Applied when you save the article."
              />
            </div>
          </div>
        </Panel>
      )}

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
          {can.publish(user.role) && !["PUBLISHED", "ARCHIVED"].includes(a.status) && (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-navy-900">Schedule</h3>
              {a.scheduleError && (() => {
                const [when, msg] = a.scheduleError.includes("|") ? a.scheduleError.split("|") : ["", a.scheduleError];
                return (
                  <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                    {when && <>Scheduled for <LocalTime iso={when} />: </>}{msg} Fix it, then schedule again or publish now.
                  </p>
                );
              })()}
              {a.scheduledAt ? (
                <p className="mt-2 text-sm text-slate-700">
                  Publishes by itself on <strong className="text-navy-900"><LocalTime iso={a.scheduledAt.toISOString()} /></strong>, with the same checks as Publish now. Save any edits before then.
                </p>
              ) : (
                <p className="mt-2 text-sm text-slate-600">Pick a date and time and it goes live by itself. The publish checks run now and again at that time.</p>
              )}
              <form action={scheduleArticle} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={a.id} />
                <ScheduleFields current={a.scheduledAt?.toISOString() ?? null} />
                <Button variant="secondary">{a.scheduledAt ? "Change time" : "Schedule"}</Button>
                {a.scheduledAt && <Button variant="secondary" formAction={cancelSchedule}>Cancel schedule</Button>}
              </form>
            </div>
          )}
          <details className="mt-3 text-xs text-slate-500">
            <summary className="cursor-pointer py-1 font-medium">What publishing needs</summary>
            Publishing needs a featured image, a primary keyword, meta title (≤60) and description (≤155), 3+ sources (2+ official),
            at least 3 internal links (currently {links}) and at least {MIN_ARTICLE_WORDS} words (currently {words}). If no author or reviewer is chosen, the
            byline is &ldquo;PlanToRelocate Editorial Team&rdquo;. A section goes live by itself once it has enough published articles.
          </details>
        </Panel>
      )}

      {a && a.figures.length > 0 && (
        <Panel className="mb-6" title={`Figures to keep current (${a.figures.length})`}>
          <div id="figures" className="scroll-mt-24 overflow-x-auto">
            <p className="mb-3 text-xs text-slate-500">
              From the figure register. When a figure is due, check it against its source, update the article, then the register is moved on in
              the next monthly refresh. Red: overdue. &ldquo;Text changed&rdquo;: the sentence holding the figure was edited here, so check it by eye.
            </p>
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="py-1.5 pr-3">Figure</th><th className="pr-3">Value</th><th className="pr-3">As of</th><th className="pr-3">Changes</th><th className="pr-3">Next check</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {a.figures.map((f) => (
                  <tr key={f.id} className="align-top">
                    <td className="py-2 pr-3">
                      {f.sourceUrl ? <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{f.label}</a> : <span className="font-medium">{f.label}</span>}
                      <div className="text-xs text-slate-500">{f.why}</div>
                      {!a.body.includes(f.quote) && !a.body.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").includes(f.quote) && <div className="text-xs font-medium text-amber-700">Text changed</div>}
                    </td>
                    <td className="pr-3">{f.value}</td>
                    <td className="whitespace-nowrap pr-3">{formatDate(f.asOf)}</td>
                    <td className="pr-3 text-xs">{{ SCHEDULED: "On a known date", IRREGULAR: "When government decides", MARKET: "With the market", STABLE: "Rarely" }[f.cadence]}</td>
                    <td className={`whitespace-nowrap pr-3 ${f.nextCheck < new Date() ? "font-semibold text-red-700" : ""}`}>{formatDate(f.nextCheck)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <form id="article-form" action={saveArticle} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {a && <input type="hidden" name="id" value={a.id} />}
        <div className="space-y-6">
          {a && checkNotes.length > 0 && (
            <Panel>
              <details>
                <summary className="cursor-pointer text-base font-semibold">Fact-check notes (internal, {checkNotes.length})</summary>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                  {checkNotes.map((n, i) => <li key={i}>{n}</li>)}
                </ul>
              </details>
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
          <Panel title="FAQs (at least 3)">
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
              {a && (() => {
                const k = { keyword: a.keyword?.keyword ?? null, title: a.title, metaTitle: a.metaTitle, metaDescription: a.metaDescription, body: a.body, faqs: a.faqs };
                const notes = [...keywordProblems(k).map((x) => `Add ${x}.`), ...keywordHints(k)];
                return notes.length ? (
                  <ul className="list-disc space-y-1 rounded-lg bg-amber-50 p-3 pl-7 text-sm text-amber-900">
                    {notes.map((n) => <li key={n}>{n}</li>)}
                  </ul>
                ) : a.keyword ? (
                  <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Keyword targeting checks pass: title, opening paragraph, meta description and FAQs.</p>
                ) : null;
              })()}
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
              <Checkbox label="News story" name="isNews" defaultChecked={a?.isNews} hint="Short, dated news (about 500–900 words). Listed under News, marked as news for Google, and goes to the top of the publish queue." />
              <Checkbox label="No ads on this page" name="adsDisabled" defaultChecked={a?.adsDisabled} />
              {a?.status === "PUBLISHED" && <Checkbox label="Substantive update" name="substantive" hint="Changes the public 'Last updated' date." />}
              <Field label="Change note (optional)" name="note" />
            </div>
          </Panel>
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur xl:sticky xl:bottom-4 xl:border-0 xl:bg-transparent xl:p-0">
            {a && a.status !== "PUBLISHED" && can.publish(user.role) ? (
              <div className="grid grid-cols-2 gap-2 xl:flex xl:flex-wrap xl:rounded-2xl xl:bg-white/90 xl:p-2 xl:shadow-lg xl:ring-1 xl:ring-slate-200 xl:backdrop-blur">
                <Button variant="secondary">Save draft</Button>
                <Button name="intent" value="publish">Save and publish</Button>
              </div>
            ) : (
              <div className="grid xl:block"><Button>Save article</Button></div>
            )}
          </div>
        </div>
      </form>
    </AdminPage>
  );
}
