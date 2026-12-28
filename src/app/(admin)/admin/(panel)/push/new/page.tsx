import { AdminPage, Flash, LinkButton } from "@/components/admin/ui";
import { PushForm } from "@/components/admin/push-form";
import { saveCampaign } from "../actions";
import { editorData } from "../editor-data";

export const metadata = { title: "New notification" };

export default async function NewPush({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const data = await editorData();
  return (
    <AdminPage title="New notification" actions={<LinkButton href="/admin/push/" variant="secondary">All notifications</LinkButton>}>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <PushForm action={saveCampaign} values={{ title: "", body: "", url: "", icon: "", image: "", buttons: [], target: {}, articleId: null, scheduledAt: null }} {...data} />
    </AdminPage>
  );
}
