import { prisma } from "@/lib/db";
import { conversationId } from "@/lib/chat/log";
import { ipHash } from "@/lib/visitor";
import { notifyTeam } from "@/lib/enquiry";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const reply = (body: { ok?: boolean; error?: string }, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** An enquiry for the team, sent from Romi's chat. Saved in Admin → Messages and emailed to the team. */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return reply({ error: "Something went wrong. Please try again." }, 400);
  }
  if (clean(b.website, 200)) return reply({ ok: true }); // honeypot

  const convo = conversationId(b.conversationId);
  const name = clean(b.name, 80);
  const email = clean(b.email, 200).toLowerCase();
  const message = typeof b.message === "string" ? b.message.replace(/\r\n/g, "\n").trim().slice(0, 3000) : "";
  const path = typeof b.path === "string" && /^\/[^\s]*$/.test(b.path) && !b.path.startsWith("//") ? b.path.slice(0, 300) : null;
  if (!convo) return reply({ error: "Something went wrong. Please refresh and try again." }, 400);
  if (!name) return reply({ error: "Please add your name." }, 400);
  if (!EMAIL_RE.test(email)) return reply({ error: "Please check your email address so we can reply." }, 400);
  if (message.length < 10) return reply({ error: "Please write a little more so we can help." }, 400);

  const ip = await ipHash();
  if (ip) {
    const recent = await prisma.contactMessage.count({ where: { ipHash: ip, createdAt: { gte: new Date(Date.now() - 3600_000) } } });
    if (recent >= 3) return reply({ error: "We've had a few messages from your connection. Please try again later." }, 429);
  }

  // The enquiry joins the chat log (the conversation may not exist yet if they asked before chatting).
  await prisma.chatConversation.upsert({
    where: { id: convo },
    create: { id: convo, pagePath: path, ipHash: ip, messageCount: 1, read: false, messages: { create: { role: "USER", content: `✉️ Message for the team: ${message}`, pagePath: path } } },
    update: { read: false, lastMessageAt: new Date(), messageCount: { increment: 1 }, messages: { create: { role: "USER", content: `✉️ Message for the team: ${message}`, pagePath: path } } },
  });
  await prisma.contactMessage.create({
    data: { name, email, topic: "Romi chat", pageUrl: `/admin/chats/${convo}/`, message, ipHash: ip },
  });
  await notifyTeam({ name, email, topic: "Romi chat", message, from: path ? `a Romi chat on ${path}` : "a Romi chat", chatId: convo });
  return reply({ ok: true });
}
