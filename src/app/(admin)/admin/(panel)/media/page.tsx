import Image from "next/image";
import { AdminPage, Button, Field, Flash, Panel, Select } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { LICENCES, UploadForm } from "@/components/admin/media-upload";
import { deleteMedia, updateMedia } from "./actions";

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const media = await prisma.media.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, key: true, url: true, width: true, height: true, alt: true, credit: true, licence: true, sourceUrl: true, size: true, _count: { select: { articles: true } } },
  });
  return (
    <AdminPage title="Media" intro="Images for articles. Use your own photos or images you have the right to use, and always add alt text.">
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <Panel title="Upload an image" className="mb-8 max-w-3xl"><UploadForm /></Panel>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {media.map((m) => (
          <div key={m.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <Image src={m.url} alt={m.alt} width={m.width} height={m.height} className="aspect-[16/9] w-full object-cover" />
            <div className="p-4 text-sm">
              <div className="mb-2 text-xs text-slate-500">{m.width}×{m.height} · {Math.round(m.size / 1024)} KB · used on {m._count.articles} article(s)</div>
              <form action={updateMedia} className="space-y-2">
                <input type="hidden" name="id" value={m.id} />
                <Field label="Alt text" name="alt" defaultValue={m.alt} required />
                <Field label="Credit" name="credit" defaultValue={m.credit} />
                <Select label="Licence" name="licence" defaultValue={m.licence} options={[{ value: "", label: "–" }, ...LICENCES]} />
                <Field label="Source URL" name="sourceUrl" type="url" defaultValue={m.sourceUrl} />
                <div className="flex gap-2"><Button variant="secondary">Save</Button><Button variant="danger" formAction={deleteMedia}>Delete</Button></div>
              </form>
            </div>
          </div>
        ))}
      </div>
    </AdminPage>
  );
}
