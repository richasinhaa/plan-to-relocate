import { AdminPage, Button, Checkbox, Field, Flash, LinkButton, Panel } from "@/components/admin/ui";
import { DailyTimeField, TesterButton } from "@/components/admin/push-form";
import { prisma } from "@/lib/db";
import { pushConfig } from "@/lib/push";
import { savePushSettings } from "../actions";

export const metadata = { title: "Push settings" };

export default async function PushSettings({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const cfg = await pushConfig();
  const testers = await prisma.pushSubscriber.count({ where: { active: true, isTester: true } });
  return (
    <AdminPage title="Push settings" actions={<LinkButton href="/admin/push/" variant="secondary">All notifications</LinkButton>}>
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <form action={savePushSettings} className="space-y-6">
        <Panel title="Guide of the day">
          <div className="space-y-4">
            <Checkbox
              label="Send one guide a day automatically"
              name="dailyAuto"
              defaultChecked={cfg.dailyAuto}
              hint="At the time below, the newest guide published in the last 14 days that hasn't been pushed yet goes to everyone. At most one a day; days with no new guide send nothing."
            />
            <DailyTimeField minute={cfg.dailyAtMinute} />
          </div>
        </Panel>
        <Panel title="The opt-in prompt on the site">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Checkbox label="Show the prompt to visitors" name="promptEnabled" defaultChecked={cfg.promptEnabled} hint="Our own small card appears first; the browser's permission box opens only after someone clicks Allow." />
            </div>
            <Field label="Title" name="promptTitle" defaultValue={cfg.promptTitle} maxLength={80} />
            <Field label="Text" name="promptText" defaultValue={cfg.promptText} maxLength={200} />
            <Field label="Allow button" name="allowText" defaultValue={cfg.allowText} maxLength={20} />
            <Field label="Not now button" name="laterText" defaultValue={cfg.laterText} maxLength={20} />
            <Field label="Show after (seconds on the page)" name="promptDelaySec" type="number" defaultValue={cfg.promptDelaySec} />
            <Field label="After “Not now”, ask again in (days)" name="laterDays" type="number" defaultValue={cfg.laterDays} />
          </div>
        </Panel>
        <Button>Save settings</Button>
      </form>
      <Panel title="Your browsers: tests and new-subscriber alerts" className="mt-6">
        <p className="mb-3 text-sm text-slate-600">
          {testers ? `${testers} browser${testers === 1 ? "" : "s"} set up.` : "No browser set up yet, so new-subscriber alerts have nowhere to go: click the button below."} &ldquo;Send test&rdquo; on a notification goes only to these, so you can check it before it reaches subscribers. They also get an alert when someone new subscribes to notifications.
        </p>
        <TesterButton vapidKey={cfg.vapidPublic} />
      </Panel>
    </AdminPage>
  );
}
