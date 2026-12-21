import { AdminPage, Button, Field, Flash, Panel } from "@/components/admin/ui";
import { currentUser } from "@/lib/auth";
import { changePassword } from "../misc-actions";

export default async function Account({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const me = (await currentUser())!;
  return (
    <AdminPage title="Account" intro={`${me.email} · ${me.role.toLowerCase()}`}>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <Panel title="Change password" className="max-w-md">
        <form action={changePassword} className="space-y-4">
          <Field label="Current password" name="current" type="password" required />
          <Field label="New password" name="next" type="password" required hint="At least 12 characters." />
          <Button>Change password</Button>
        </form>
      </Panel>
    </AdminPage>
  );
}
