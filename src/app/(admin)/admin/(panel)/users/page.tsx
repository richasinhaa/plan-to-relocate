import { AdminPage, Button, Field, Flash, Panel, Select, Table } from "@/components/admin/ui";
import { Dropdown } from "@/components/dropdown";
import { prisma } from "@/lib/db";
import { currentUser, can } from "@/lib/auth";
import { createUser, updateUser } from "../misc-actions";

const ROLES = [
  { value: "WRITER", label: "Writer: drafts and submits for review" },
  { value: "FACT_CHECKER", label: "Fact-checker: reviews content and verifies data" },
  { value: "EDITOR", label: "Editor: publishes and edits data" },
  { value: "ADMIN", label: "Admin: everything, incl. users and settings" },
];

export default async function Users({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const me = (await currentUser())!;
  if (!can.manageUsers(me.role)) return <AdminPage title="Users"><p className="text-sm">Only admins can manage users.</p></AdminPage>;
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <AdminPage title="Users">
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <Table head={["Email", "Role", "Active", ""]}>
        {users.map((u) => (
          <tr key={u.id}>
            <td className="px-4 py-3">{u.email}{u.id === me.id && <span className="ml-2 text-xs text-slate-500">(you)</span>}</td>
            <td className="px-4 py-3" colSpan={3}>
              {u.id === me.id ? (
                <span className="text-slate-600">{u.role.toLowerCase()}</span>
              ) : (
                <form action={updateUser} className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="id" value={u.id} />
                  <div className="w-40"><Dropdown name="role" ariaLabel="Role" defaultValue={u.role} options={ROLES.map((r) => ({ value: r.value, label: r.value.toLowerCase().replace("_", " ") }))} className="rounded-lg px-2 py-1.5 text-sm" /></div>
                  <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="active" defaultChecked={u.active} /> active</label>
                  <Button variant="secondary">Update</Button>
                </form>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Panel title="Add a user" className="mt-6">
        <form action={createUser} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Email" name="email" type="email" required />
          <Field label="Name" name="name" />
          <Select label="Role" name="role" defaultValue="WRITER" options={ROLES} />
          <Field label="Temporary password" name="password" type="password" required hint="At least 8 characters. They can change it under Account." />
          <div><Button>Create user</Button></div>
        </form>
      </Panel>
    </AdminPage>
  );
}
