import { LocalTime } from "@/components/local-time";
import Link from "next/link";
import { AdminPage, Button, Flash, Panel, ResultCount } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { deleteOldChats, markAllChatsRead } from "./actions";

const PAGE = 50;
const strip = (s: string) => s.replace(/\[\[(email|gap):[^\]]*\]\]|\[\[contact\]\]/g, "").trim();

/** 24 hours before now (a request-time value, kept out of render for the React purity lint). */
const dayAgo = () => new Date(Date.now() - 86400_000);

export default async function Chats({ searchParams }: { searchParams: Promise<{ ok?: string; filter?: string; page?: string }> }) {
  await requireUser(can.publish);
  const { ok, filter, page: pageParam } = await searchParams;
  const unreadOnly = filter === "unread";
  const withEmail = filter === "email";
  const page = Math.max(1, Number(pageParam) || 1);

  const leadConvos = await prisma.lead.findMany({ where: { kind: "CHAT", chatConversationId: { not: null } }, select: { chatConversationId: true, toCity: true } });
  const leadByConvo = new Map<string, string[]>();
  for (const l of leadConvos) leadByConvo.set(l.chatConversationId!, [...(leadByConvo.get(l.chatConversationId!) ?? []), l.toCity ?? ""]);

  const where = unreadOnly ? { read: false } : withEmail ? { id: { in: [...leadByConvo.keys()] } } : {};
  const [list, total, unread, today] = await Promise.all([
    prisma.chatConversation.findMany({
      where,
      orderBy: { lastMessageAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: { messages: { where: { role: "USER" }, orderBy: { createdAt: "asc" }, take: 1, select: { content: true } } },
    }),
    prisma.chatConversation.count({ where }),
    prisma.chatConversation.count({ where: { read: false } }),
    prisma.chatConversation.count({ where: { createdAt: { gte: dayAgo() } } }),
  ]);
  const tabs = [
    { key: "", label: "All" },
    { key: "unread", label: `Unread (${unread})` },
    { key: "email", label: `Asked for email (${leadByConvo.size})` },
  ];

  return (
    <AdminPage
      title="Chats"
      intro={<>Conversations with Romi, the chat assistant. {unread} unread · {today} started in the last 24 hours. A chat turns unread again when the visitor writes more. Email requests are also in <Link href="/admin/leads/?tab=chat" className="underline">Leads</Link>. Delete chats after 12 months (privacy policy).</>}
      actions={
        <>
          {unread > 0 && <form action={markAllChatsRead}><Button variant="secondary">Mark all read</Button></form>}
          <form action={deleteOldChats}><Button variant="secondary">Delete chats older than 12 months</Button></form>
        </>
      }
    >
      <Flash message={ok} />
      <nav className="mb-5 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link key={t.key} href={t.key ? `/admin/chats/?filter=${t.key}` : "/admin/chats/"} className={`rounded-full px-4 py-2 text-sm font-medium ${(filter ?? "") === t.key ? "bg-navy-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      <ResultCount shown={total} noun={["conversation", "conversations"]} filters={[unreadOnly && "Unread", withEmail && "Asked for email"]} />
      {list.length === 0 && <Panel><p className="text-slate-600">{unreadOnly ? "All caught up! 🎉" : "No chats yet. They appear here as soon as a visitor talks to Romi."}</p></Panel>}
      <div className="grid gap-2">
        {list.map((c) => {
          const emails = leadByConvo.get(c.id);
          return (
            <Link
              key={c.id}
              href={`/admin/chats/${c.id}/`}
              className={`group flex items-start gap-3 rounded-2xl border bg-white p-4 transition hover:border-navy-700 ${c.read ? "border-slate-200" : "border-slate-200 border-l-4 border-l-orange-500"}`}
            >
              <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${c.read ? "bg-transparent" : "bg-orange-600"}`} />
              <div className="min-w-0 flex-1">
                <div className={`line-clamp-2 ${c.read ? "text-slate-700" : "font-semibold text-slate-900"}`}>{strip(c.messages[0]?.content ?? "(no message)")}</div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span><LocalTime date={c.lastMessageAt} /></span>
                  <span>{c.messageCount} message{c.messageCount === 1 ? "" : "s"}</span>
                  {c.pagePath && <span className="break-all">started on {c.pagePath}</span>}
                  {emails && <span className="rounded-full bg-emerald-50 px-2 font-semibold text-emerald-700">📬 wants email: {emails.join(", ")}</span>}
                </div>
              </div>
              <span aria-hidden className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-navy-900">→</span>
            </Link>
          );
        })}
      </div>
      {total > PAGE && (
        <div className="mt-5 flex items-center gap-3 text-sm">
          {page > 1 && <Link className="underline" href={`/admin/chats/?${new URLSearchParams({ ...(filter ? { filter } : {}), page: String(page - 1) })}`}>← Newer</Link>}
          <span className="text-slate-500">Page {page} of {Math.ceil(total / PAGE)}</span>
          {page * PAGE < total && <Link className="underline" href={`/admin/chats/?${new URLSearchParams({ ...(filter ? { filter } : {}), page: String(page + 1) })}`}>Older →</Link>}
        </div>
      )}
    </AdminPage>
  );
}
