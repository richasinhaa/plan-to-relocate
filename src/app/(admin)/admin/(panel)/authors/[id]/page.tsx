import { notFound } from "next/navigation";
import { AdminPage, Button, Checkbox, Field, Flash, Panel, Select, TextArea } from "@/components/admin/ui";
import { RowsEditor } from "@/components/admin/rows-editor";
import { UploadForm } from "@/components/admin/media-upload";
import { prisma } from "@/lib/db";
import { saveAuthor } from "../../misc-actions";

export default async function EditAuthor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const [a, users, media] = await Promise.all([
    id === "new" ? null : prisma.author.findUnique({ where: { id } }),
    prisma.user.findMany({ orderBy: { email: "asc" } }),
    prisma.media.findMany({ orderBy: { createdAt: "desc" }, take: 300, select: { id: true, alt: true, url: true } }),
  ]);
  const photo = media.find((m) => m.id === a?.photoId);
  if (id !== "new" && !a) notFound();
  const links = Object.entries((a?.links ?? {}) as Record<string, string>).map(([key, value]) => ({ key, value }));
  return (
    <AdminPage title={a?.name ?? "New author"}>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      {a && (
        <Panel className="mb-6 max-w-3xl" title="Photo">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[7rem_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photo ? <img src={`${photo.url}?w=224&ar=1x1`} alt={photo.alt} className="h-28 w-28 rounded-full object-cover" /> : <div className="grid h-28 w-28 place-items-center rounded-full bg-slate-100 text-xs text-slate-500">No photo</div>}
            <div>
              <UploadForm returnTo={`/admin/authors/${a.id}/`} defaultAlt={a.name} compact />
              <p className="mt-2 text-xs text-slate-500">A clear, square head-and-shoulders photo works best. Uploading sets it straight away; save any text changes first. It shows on the author page, in the article boxes and to Google.</p>
            </div>
          </div>
        </Panel>
      )}
      <form action={saveAuthor} className="max-w-3xl space-y-6">
        {a && <input type="hidden" name="id" value={a.id} />}
        <Panel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name" name="name" defaultValue={a?.name} required />
            <Field label="Slug" name="slug" defaultValue={a?.slug} required hint="URL: /authors/slug/" />
            <Field label="Role" name="role" defaultValue={a?.role} required placeholder="Editor, Cost of Living" />
            <Select label="Linked admin user" name="userId" defaultValue={a?.userId} options={[{ value: "", label: "–" }, ...users.map((u) => ({ value: u.id, label: u.email }))]} />
          </div>
          <div className="mt-4 space-y-4">
            <TextArea label="Bio" name="bio" defaultValue={a?.bio} rows={5} />
            {a && (
              <Select
                label="Photo (or pick one you uploaded before)"
                name="photoId"
                defaultValue={a.photoId ?? ""}
                options={[{ value: "", label: "– none –" }, ...media.map((m) => ({ value: m.id, label: m.alt.slice(0, 70) }))]}
              />
            )}
            <TextArea label="Background and credentials" name="credentials" defaultValue={a?.credentials} rows={3} />
            <Field label="Focus areas" name="expertise" defaultValue={a?.expertise.join(", ")} hint="Comma-separated" />
            <Checkbox label="This is a team, not a person" name="isTeam" defaultChecked={a?.isTeam} hint="Team bylines are described to Google as an organization. Use a person's name only for a real person." />
          </div>
        </Panel>
        <Panel title="Profile links">
          <RowsEditor name="links" addLabel="Add link" initial={links} columns={[{ key: "key", label: "Name (e.g. LinkedIn)" }, { key: "value", label: "URL", type: "url" }]} />
        </Panel>
        <Button>Save author</Button>
      </form>
    </AdminPage>
  );
}
