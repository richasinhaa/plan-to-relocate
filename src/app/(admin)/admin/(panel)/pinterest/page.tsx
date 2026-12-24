import { AdminPage, Panel } from "@/components/admin/ui";
import { PinterestIcon } from "@/components/article/engage";
import { prisma } from "@/lib/db";
import { pinPath, pinterestSaveUrl } from "@/lib/pin-links";
import { absoluteUrl, pillarInfo, PILLARS } from "@/lib/site";

const field = "mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base sm:text-sm";

export default async function PinterestPage() {
  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED", noindex: false },
    orderBy: { publishedAt: "desc" },
    select: { id: true, slug: true, pillar: true, title: true, metaDescription: true, featuredImageId: true },
  });
  const withImage = articles.filter((a) => a.featuredImageId).length;
  const parts = Math.ceil(articles.length / 200);
  return (
    <AdminPage
      title="Pinterest"
      intro="Every published guide has a tall Pinterest pin made automatically: its photo, its category and its title. The pin title is the guide title and the description is the meta description. Readers can save pins from each guide too."
    >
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
                <PinterestIcon className="h-4 w-4 [&_circle]:fill-white [&_text]:fill-[#E60023]" /> Download pins file{parts > 1 ? ` (part ${i + 1})` : ""}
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
          const page = absoluteUrl(`/${p.slug}/${a.slug}/`);
          return (
            <div key={a.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={a.title} loading="lazy" width={1000} height={1500} className="aspect-[2/3] w-full bg-slate-100 object-cover" />
              <div className="flex gap-2 p-2.5">
                <a href={pinterestSaveUrl(page, absoluteUrl(img), a.metaDescription ?? a.title)} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-full bg-[#E60023] px-3 py-2 text-center text-xs font-semibold text-white">Save</a>
                <a href={img} download className="flex-1 rounded-full border border-slate-300 px-3 py-2 text-center text-xs font-semibold">Download</a>
              </div>
              {!a.featuredImageId && <p className="px-2.5 pb-2.5 text-[11px] text-amber-700">No photo yet: add one for a better pin.</p>}
            </div>
          );
        })}
      </div>
    </AdminPage>
  );
}
