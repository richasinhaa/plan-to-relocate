import { LocalTime } from "@/components/local-time";
import Link from "next/link";
import { AdminPage, Button, Flash, Panel, ResultCount } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { deleteMessage, toggleRead } from "./actions";
import { RefreshInbox } from "@/components/admin/chat-inbox";

export default async function Messages({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser(can.publish);
  const { ok } = await searchParams;
  const list = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const unread = list.filter((m) => !m.read).length;
  return (
    <AdminPage title="Messages" intro={`Sent through the contact form. ${unread} unread. Reply from your own email; messages older than two years should be deleted (privacy policy).`}>
      <RefreshInbox key={unread} />
      <Flash message={ok} />
      {list.length > 0 && <ResultCount shown={list.length} noun={["message", "messages"]} filters={[unread > 0 && `${unread} unread`]} />}
      {list.length === 0 && <Panel><p className="text-slate-600">No messages yet.</p></Panel>}
      <div className="grid gap-4">
        {list.map((m) => (
          <Panel key={m.id} className={m.read ? "opacity-70" : "border-l-4 border-l-orange-500"}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-slate-900">{m.name} <span className="font-normal text-slate-500">· {m.topic}</span></div>
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic} – PlanToRelocate`)}`} className="text-sm text-navy-700 underline">{m.email}</a>
                <div className="text-xs text-slate-500"><LocalTime date={m.createdAt} style="datetime" />{m.pageUrl?.startsWith("/admin/chats/") ? <> · <Link href={m.pageUrl} className="text-navy-700 underline">read the Romi chat</Link></> : m.pageUrl ? <> · page: <span className="break-all">{m.pageUrl}</span></> : null}</div>
              </div>
              <div className="flex gap-2">
                <form action={toggleRead}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="read" value={m.read ? "0" : "1"} /><Button variant="secondary">{m.read ? "Mark unread" : "Mark read"}</Button></form>
                <form action={deleteMessage}><input type="hidden" name="id" value={m.id} /><Button variant="danger">Delete</Button></form>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-slate-800">{m.message}</p>
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
