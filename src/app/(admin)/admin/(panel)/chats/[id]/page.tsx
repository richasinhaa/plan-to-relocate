import { LocalTime } from "@/components/local-time";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPage, Button, Panel } from "@/components/admin/ui";
import { Rich } from "@/components/chat/rich-text";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { deleteChat, setChatRead } from "../actions";

export default async function ChatTranscript({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(can.publish);
  const { id } = await params;
  const chat = await prisma.chatConversation.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: "asc" } } } });
  if (!chat) notFound();
  // Opening a chat marks it read, which clears it from the inbox bubble.
  if (!chat.read) await prisma.chatConversation.update({ where: { id }, data: { read: true } });
  const leads = await prisma.lead.findMany({ where: { chatConversationId: id }, orderBy: { createdAt: "asc" } });

  return (
    <AdminPage
      title="Chat with Romi"
      intro={
        <>
          Started <LocalTime date={chat.createdAt} />{chat.pagePath ? <> on <a href={chat.pagePath} target="_blank" className="underline">{chat.pagePath}</a></> : null} · {chat.messageCount} messages · last message <LocalTime date={chat.lastMessageAt} />
        </>
      }
      actions={
        <>
          <Link href="/admin/chats/" className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50">← All chats</Link>
          <form action={setChatRead}><input type="hidden" name="id" value={id} /><input type="hidden" name="read" value="0" /><Button variant="secondary">Mark unread</Button></form>
          <form action={deleteChat}><input type="hidden" name="id" value={id} /><Button variant="danger">Delete</Button></form>
        </>
      }
    >
      {leads.map((l) => (
        <Panel key={l.id} className="mb-4 border-l-4 border-l-emerald-500">
          <p className="font-semibold text-slate-900">📬 {l.name} asked for more on {l.toCity} by email</p>
          <p className="mt-1 text-sm">
            <a href={`mailto:${l.email}?subject=${encodeURIComponent(`More on ${l.toCity ?? "your move"} – PlanToRelocate`)}`} className="text-navy-700 underline">{l.email}</a>
            <span className="text-slate-500"> · <LocalTime date={l.createdAt} /> · {l.status.toLowerCase()}{l.updatesConsent ? " · wants guide updates" : ""} · </span>
            <Link href={`/admin/leads/?tab=chat#${l.id}`} className="underline">open lead</Link>
          </p>
        </Panel>
      ))}
      <Panel>
        <div className="space-y-4 text-[15px] leading-relaxed">
          {chat.messages.map((m) => {
            const offered = /\[\[email:([^\]]*)\]\]/.exec(m.content)?.[1];
            const gaps = [...m.content.matchAll(/\[\[gap:([^\]]*)\]\]/g)].map((g) => g[1]);
            const contactUs = m.content.includes("[[contact]]");
            const text = m.content.replace(/\[\[(email|gap):[^\]]*\]\]|\[\[contact\]\]/g, "").trim();
            return m.role === "USER" ? (
              <div key={m.id} className="flex flex-col items-end">
                <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-navy-900 px-3.5 py-2.5 text-white">{text}</div>
                <div className="mt-1 text-xs text-slate-500">Visitor · <LocalTime date={m.createdAt} />{m.pagePath && m.pagePath !== chat.pagePath ? ` · on ${m.pagePath}` : ""}</div>
              </div>
            ) : (
              <div key={m.id} className="flex flex-col items-start">
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5 text-slate-800">
                  <Rich text={text} />
                  {offered && <p className="mt-2 text-xs font-semibold text-orange-700">📬 Offered to email more on {offered}</p>}
                  {contactUs && <p className="mt-2 text-xs font-semibold text-navy-700">✉️ Offered the contact form</p>}
                  {gaps.length > 0 && <p className="mt-2 text-xs font-semibold text-sky-800">🗺️ Not covered yet: {gaps.join(", ")} (team emailed)</p>}
                </div>
                <div className="mt-1 text-xs text-slate-500">Romi · <LocalTime date={m.createdAt} /></div>
              </div>
            );
          })}
        </div>
      </Panel>
    </AdminPage>
  );
}
