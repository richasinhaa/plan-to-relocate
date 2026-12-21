import { Button, Field, Select } from "@/components/admin/ui";
import { uploadMedia } from "@/app/(admin)/admin/(panel)/media/actions";

export const LICENCES = ["Own photo", "Commissioned (rights owned)", "Unsplash Licence", "Pexels Licence", "CC BY 4.0", "CC0", "Licensed stock"].map((l) => ({ value: l, label: l }));

export function UploadForm({ returnTo }: { returnTo?: string }) {
  return (
    <form action={uploadMedia} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      <label className="block sm:col-span-2">
        <span className="text-sm font-medium">Image</span>
        <input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required className="mt-1 block w-full text-sm" />
        <span className="mt-1 block text-xs text-slate-500">JPG, PNG, WebP or AVIF, up to 15 MB. Resized to 2000 px wide and converted to WebP automatically.</span>
      </label>
      <div className="sm:col-span-2"><Field label="Alt text" name="alt" required hint="Describe what the image shows, e.g. 'Rows of terraced houses in Manchester'." /></div>
      <Field label="Credit" name="credit" hint="Photographer or source name, shown under the image." />
      <Select label="Licence" name="licence" options={[{ value: "", label: "–" }, ...LICENCES]} />
      <div className="sm:col-span-2"><Field label="Source URL" name="sourceUrl" type="url" hint="Where the image came from, if not your own." /></div>
      <div><Button>Upload image</Button></div>
    </form>
  );
}

