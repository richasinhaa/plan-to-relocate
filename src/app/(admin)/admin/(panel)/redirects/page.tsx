import { AdminPage, Button, Field, Flash, Panel, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { addRedirect, deleteRedirect } from "../misc-actions";

export default async function Redirects({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const list = await prisma.redirect.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <AdminPage title="Redirects" intro="301 redirects. Changing a published article's URL adds one automatically.">
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <Panel title="Add a redirect" className="mb-6">
        <form action={addRedirect} className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="From path" name="fromPath" required placeholder="/old-page/" />
          <Field label="To path or URL" name="toPath" required placeholder="/new-page/" />
          <Button>Add</Button>
        </form>
      </Panel>
      <Table head={["From", "To", "Type", "Hits", ""]}>
        {list.map((r) => (
          <tr key={r.id}>
            <td className="px-4 py-3 font-mono text-xs">{r.fromPath}</td>
            <td className="px-4 py-3 font-mono text-xs">{r.toPath}</td>
            <td className="px-4 py-3 text-slate-600">{r.auto ? "automatic" : "manual"}</td>
            <td className="px-4 py-3 text-slate-600">{r.hits}</td>
            <td className="px-4 py-3"><form action={deleteRedirect}><input type="hidden" name="id" value={r.id} /><Button variant="danger">Delete</Button></form></td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
}
