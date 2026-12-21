import { Button, Field, Select } from "@/components/admin/ui";
import { uploadMedia } from "@/app/(admin)/admin/(panel)/media/actions";
import { DEFAULT_CREDIT, DEFAULT_LICENCE } from "@/lib/media";

export const LICENCES = ["Own photo", "Commissioned (rights owned)", "Unsplash Licence", "Pexels Licence", "CC BY 4.0", "CC0", "Licensed stock"].map((l) => ({ value: l, label: l }));

/** Every field is pre-filled; anything left blank is filled in on upload (see uploadMedia). */
export function UploadForm({ returnTo, defaultAlt, compact }: { returnTo?: string; defaultAlt?: string; compact?: boolean }) {
  const extra = (
    <>
      <Field label="Credit" name="credit" defaultValue={DEFAULT_CREDIT} hint="Shown under the image. Change it if someone else took the photo." />
      <Select label="Licence" name="licence" defaultValue={DEFAULT_LICENCE} options={LICENCES} />
      <div className="sm:col-span-2"><Field label="Source URL" name="sourceUrl" type="url" hint="Where the image came from, if not your own." /></div>
    </>
  );
  return (
    <form action={uploadMedia} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      <label className="block sm:col-span-2">
        <span className="text-sm font-medium">Image</span>
        <input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required className="mt-1 block w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-navy-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white" />
        <span className="mt-1 block text-xs text-slate-500">JPG, PNG, WebP or AVIF, up to 15 MB. Resized to 2000 px wide and converted to WebP automatically.</span>
      </label>
      <div className="sm:col-span-2">
        <Field
          label="Alt text"
          name="alt"
          defaultValue={defaultAlt}
          hint={defaultAlt
            ? "Filled in from the article title. Edit it to describe what the photo shows if you like."
            : "Optional: if left blank, it's made from the file name (e.g. terraced-houses-manchester.jpg → \"Terraced houses Manchester\")."}
        />
      </div>
      {compact ? (
        <details className="sm:col-span-2">
          <summary className="cursor-pointer py-1 text-sm font-medium text-slate-600">Credit, licence and source (pre-filled)</summary>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">{extra}</div>
        </details>
      ) : extra}
      <div><Button>{compact ? "Upload and use this image" : "Upload image"}</Button></div>
    </form>
  );
}

