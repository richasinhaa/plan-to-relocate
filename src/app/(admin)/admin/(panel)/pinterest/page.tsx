import { AdminPage, Panel } from "@/components/admin/ui";
import { PinterestIcon } from "@/components/article/engage";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { pinPath } from "@/lib/pin-links";
import { infographicFor, infographicPath } from "@/lib/infographics";
import { connection, pinterestConfigured } from "@/lib/pinterest";
import { pillarInfo, PILLARS } from "@/lib/site";
import { disconnectPinterest, pinMissing } from "../pinterest-actions";
import { PinCardActions } from "./pin-card-actions";

const field = "mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base sm:text-sm";

export default async function PinterestPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const kind = sp.view === "infographic" ? "infographic" : "guide";
  const cat = PILLARS.some((p) => p.slug === sp.cat) ? sp.cat : undefined;
  const [conn, pinned] = await Promise.all([
    connection(),
    prisma.pinterestPin.groupBy({ by: ["articleId", "kind"], _count: { _all: true }, _max: { createdAt: true } }),
  ]);
  // Pin history for both images of every guide: this tab's drives the card, the other is shown beside it.
  const byKind = (k: string) => new Map(pinned.filter((r) => (r.kind ?? "guide") === k).map((r) => [r.articleId, { n: r._count._all, last: r._max.createdAt }]));
  const counts = byKind(kind);
  const otherCounts = byKind(kind === "guide" ? "infographic" : "guide");
  const guidePinned = byKind("guide").size;
  const igPinned = byKind("infographic").size;
  const configured = pinterestConfigured();
  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED", noindex: false },
    orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
    select: { id: true, slug: true, pillar: true, title: true, metaDescription: true, featuredImageId: true },
  });
  const withImage = articles.filter((a) => a.featuredImageId).length;
  const parts = Math.ceil(articles.length / 200);
  // The cards shown: the guide pins, or the infographics (only guides that have one), optionally one category.
  const pool = kind === "infographic" ? articles.filter((a) => infographicFor(a.pillar, a.slug)) : articles;
  const shown = cat ? pool.filter((a) => pillarInfo(a.pillar).slug === cat) : pool;
  const notPinned = pool.filter((a) => !counts.has(a.id)).length;
  const what = kind === "infographic" ? "infographics" : "guides";
  const tab = (active: boolean) => `rounded-full px-4 py-2 text-sm font-semibold ${active ? "bg-[#021E39] text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`;
  const chip = (active: boolean) => `rounded-full px-3 py-1.5 text-xs font-semibold ${active ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`;
  const href = (v: string, c?: string) => `/admin/pinterest/?view=${v}${c ? `&cat=${c}` : ""}`;
  const btn = "inline-flex items-center justify-center gap-1.5 rounded-full bg-[#E60023] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ad081b]";
  return (
    <AdminPage
      title="Pinterest"
      intro="Every published guide has two tall Pinterest images made automatically: the guide pin (its photo, category and title) and its infographic. Pinned from here, the board is the guide's category and the pin links to the guide."
    >
      {sp.error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{sp.error}</p>}
      {sp.pinned && !sp.error && <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{sp.pinned === "1" ? "Pinned." : `${sp.pinned} ${what} pinned.`}</p>}
      {sp.connected && <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Pinterest connected.</p>}

      <Panel title="Pin straight to Pinterest" className="mb-8">
        {conn ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-700">
              Connected{conn.username ? <> as <strong>@{conn.username}</strong></> : ""}. <strong>Pin</strong> on a card below makes the pin with its title, description and category board (the board is made if it doesn&apos;t exist). {notPinned} of {pool.length} {what} not pinned yet.
            </p>
            <div className="flex flex-wrap gap-2">
              {notPinned > 0 && (
                <form action={pinMissing}>
                  <input type="hidden" name="kind" value={kind} />
                  <button className={btn}><PinterestIcon className="h-4 w-4 [&_path]:fill-white" /> Pin the next {Math.min(10, notPinned)} not pinned</button>
                </form>
              )}
              <form action={disconnectPinterest}>
                <button className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold">Disconnect</button>
              </form>
            </div>
          </div>
        ) : configured ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-700">Connect your Pinterest business account once, then pin any guide in one click with the right title, description and board.</p>
            {/* A full page load: this route sends the browser on to Pinterest. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/admin/pinterest-connect/" className={btn}><PinterestIcon className="h-4 w-4 [&_path]:fill-white" /> Connect Pinterest</a>
          </div>
        ) : (
          <div className="text-sm text-slate-700">
            <p className="mb-2">Pinterest&apos;s Save link can&apos;t set the title, description or board. To pin with all three in one click, connect Pinterest (one-time setup):</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>At developers.pinterest.com, sign in with the business account and create an app (My apps → Connect app).</li>
              <li>Add the redirect URI <code className="rounded bg-slate-100 px-1">https://www.plantorelocate.com/admin/pinterest-callback/</code>.</li>
              <li>In Railway Variables add <code className="rounded bg-slate-100 px-1">PINTEREST_APP_ID</code> and <code className="rounded bg-slate-100 px-1">PINTEREST_APP_SECRET</code>, then click Connect here.</li>
            </ol>
            <p className="mt-2 text-slate-500">Until then, use Save below (counted here) or the bulk file, which does set title, description and board.</p>
          </div>
        )}
      </Panel>
      <Panel title="Add all guides to Pinterest at once" className="mb-8">
        <ol className="mb-5 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
          <li>On Pinterest, switch to a free business account and create the board (or one board per category, named as below).</li>
          <li>Download the file below.</li>
          <li>In Pinterest, open <strong>Create → Create Pins in bulk</strong> (or Settings → Bulk create Pins) and upload the file.</li>
          <li>Later, download only the guides published since your last upload and repeat.</li>
        </ol>
        <form action="/admin/pinterest-export/" method="get" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-medium">Boards
            <select name="boards" defaultValue="category" className={field}>
              <option value="category">One board per category</option>
              <option value="one">One board for everything</option>
            </select>
          </label>
          <label className="text-sm font-medium">Category board names start with
            <input name="prefix" placeholder="(nothing)" maxLength={40} className={field} />
            <span className="mt-1 block text-xs font-normal text-slate-500">Boards: {PILLARS.slice(0, 2).map((p) => p.title).join(", ")}…</span>
          </label>
          <label className="text-sm font-medium">Board name (one board)
            <input name="board" defaultValue="Moving Abroad Guides" maxLength={60} className={field} />
          </label>
          <label className="text-sm font-medium">Images
            <select name="images" defaultValue={kind} className={field}>
              <option value="guide">Guide pins</option>
              <option value="infographic">Infographics</option>
            </select>
          </label>
          <label className="text-sm font-medium">Published since (optional)
            <input name="since" type="date" className={field} />
          </label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="only" value="image" /> Only guides with a photo ({withImage} of {articles.length})
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2 sm:justify-end">
            {Array.from({ length: Math.max(1, parts) }, (_, i) => (
              <button key={i} name="part" value={i + 1} className="inline-flex items-center gap-2 rounded-full bg-[#E60023] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ad081b]">
                <PinterestIcon className="h-4 w-4 [&_path]:fill-white" /> Download pins file{parts > 1 ? ` (part ${i + 1})` : ""}
              </button>
            ))}
          </div>
        </form>
      </Panel>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Link href={href("guide", cat)} className={tab(kind === "guide")}>Guide pins ({articles.length} · {guidePinned} pinned)</Link>
        <Link href={href("infographic", cat)} className={tab(kind === "infographic")}>Infographics ({articles.filter((a) => infographicFor(a.pillar, a.slug)).length} · {igPinned} pinned)</Link>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link href={href(kind)} className={chip(!cat)}>All categories</Link>
        {PILLARS.map((p) => {
          const n = pool.filter((a) => pillarInfo(a.pillar).slug === p.slug).length;
          return n ? <Link key={p.slug} href={href(kind, p.slug)} className={chip(cat === p.slug)}>{p.title} ({n})</Link> : null;
        })}
      </div>
      <h2 className="mb-3 text-base font-semibold">{shown.length} {kind === "infographic" ? "infographics" : "pins"}{cat ? ` in ${PILLARS.find((p) => p.slug === cat)?.title}` : ""}</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((a) => {
          const p = pillarInfo(a.pillar);
          const ig = kind === "infographic" ? infographicFor(a.pillar, a.slug) : null;
          const img = ig ? infographicPath(p.slug, a.slug) : pinPath(p.slug, a.slug);
          const c = counts.get(a.id);
          return (
            <div key={`${kind}-${a.id}`} id={`g-${a.id}`} className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={ig ? `Infographic: ${ig.title}` : a.title} loading="lazy" width={1000} height={1500} className="aspect-[2/3] w-full bg-slate-100 object-cover" />
              <div className="px-2.5 pt-2.5">
                <span className="inline-block rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">{p.title}</span>
                <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-800">{ig ? ig.title : a.title}</p>
                {ig && <p className="line-clamp-1 text-[11px] text-slate-500">From: {a.title}</p>}
              </div>
              {(() => {
                const o = otherCounts.get(a.id);
                const label = kind === "guide" ? "Infographic" : "Guide pin";
                return <p className={`px-2.5 pt-1 text-[11px] ${o ? "font-semibold text-emerald-700" : "text-slate-500"}`}>{label}: {o ? `pinned ${o.n}× · last ${o.last ? o.last.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : ""}` : "not pinned yet"}</p>;
              })()}
              <PinCardActions id={a.id} kind={kind} img={img} board={p.title} connected={Boolean(conn)} count={c?.n ?? 0} last={c?.last?.toISOString() ?? null} />
              {!ig && !a.featuredImageId && <p className="px-2.5 pb-2.5 text-[11px] text-amber-700">No photo yet: add one for a better pin.</p>}
            </div>
          );
        })}
      </div>
    </AdminPage>
  );
}
