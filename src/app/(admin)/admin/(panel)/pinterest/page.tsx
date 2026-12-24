import { AdminPage, Panel } from "@/components/admin/ui";
import { PinterestIcon } from "@/components/article/engage";
import { prisma } from "@/lib/db";
import { pinPath } from "@/lib/pin-links";
import { connection, pinterestConfigured } from "@/lib/pinterest";
import { pillarInfo, PILLARS } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { disconnectPinterest, pinGuide, pinMissing } from "../pinterest-actions";

const field = "mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base sm:text-sm";

export default async function PinterestPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [conn, pinned] = await Promise.all([
    connection(),
    prisma.pinterestPin.groupBy({ by: ["articleId"], _count: { _all: true }, _max: { createdAt: true } }),
  ]);
  const counts = new Map(pinned.map((r) => [r.articleId, { n: r._count._all, last: r._max.createdAt }]));
  const configured = pinterestConfigured();
  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED", noindex: false },
    orderBy: { publishedAt: "desc" },
    select: { id: true, slug: true, pillar: true, title: true, metaDescription: true, featuredImageId: true },
  });
  const withImage = articles.filter((a) => a.featuredImageId).length;
  const parts = Math.ceil(articles.length / 200);
  const notPinned = articles.filter((a) => !counts.has(a.id)).length;
  const btn = "inline-flex items-center justify-center gap-1.5 rounded-full bg-[#E60023] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ad081b]";
  return (
    <AdminPage
      title="Pinterest"
      intro="Every published guide has a tall Pinterest pin made automatically: its photo, its category and its title. Pinned from here, the pin title is the guide title, the description is the meta description and the board is the guide's category."
    >
      {sp.error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{sp.error}</p>}
      {sp.pinned && !sp.error && <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{sp.pinned === "1" ? "Pinned." : `${sp.pinned} guides pinned.`}</p>}
      {sp.connected && <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Pinterest connected.</p>}

      <Panel title="Pin straight to Pinterest" className="mb-8">
        {conn ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-700">
              Connected{conn.username ? <> as <strong>@{conn.username}</strong></> : ""}. <strong>Pin</strong> on a guide below makes the pin with its title, description and category board (the board is made if it doesn&apos;t exist). {notPinned} of {articles.length} guides not pinned yet.
            </p>
            <div className="flex flex-wrap gap-2">
              {notPinned > 0 && (
                <form action={pinMissing}>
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

      <h2 className="mb-3 text-base font-semibold">{articles.length} pins</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {articles.map((a) => {
          const p = pillarInfo(a.pillar);
          const img = pinPath(p.slug, a.slug);
          const c = counts.get(a.id);
          return (
            <div key={a.id} id={`g-${a.id}`} className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={a.title} loading="lazy" width={1000} height={1500} className="aspect-[2/3] w-full bg-slate-100 object-cover" />
              <div className="flex gap-2 p-2.5">
                {conn ? (
                  <form action={pinGuide} className="flex-1">
                    <input type="hidden" name="id" value={a.id} />
                    <button className="w-full rounded-full bg-[#E60023] px-3 py-2 text-center text-xs font-semibold text-white">{c ? "Pin again" : "Pin"}</button>
                  </form>
                ) : (
                  <a href={`/admin/pinterest-save/?id=${a.id}`} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-full bg-[#E60023] px-3 py-2 text-center text-xs font-semibold text-white">Save</a>
                )}
                <a href={img} download className="flex-1 rounded-full border border-slate-300 px-3 py-2 text-center text-xs font-semibold">Download</a>
              </div>
              <p className={`px-2.5 pb-2 text-[11px] ${c ? "font-semibold text-emerald-700" : "text-slate-400"}`}>
                {c ? `Pinned ${c.n}× · last ${c.last ? formatDate(c.last) : ""}` : "Not pinned yet"} · {p.title}
              </p>
              {!a.featuredImageId && <p className="px-2.5 pb-2.5 text-[11px] text-amber-700">No photo yet: add one for a better pin.</p>}
            </div>
          );
        })}
      </div>
    </AdminPage>
  );
}
