import { prisma } from "@/lib/db";
import { conversationId } from "@/lib/chat/log";
import { ipHash } from "@/lib/visitor";
import { loadGuides, search } from "@/lib/chat/guides";
import { magnetFor } from "@/lib/magnets";
import { sendEmail, syncContact } from "@/lib/email";
import { romiEmail } from "@/lib/email-templates";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const reply = (body: { ok?: boolean; error?: string }, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * "Email me more about this location" from Romi. Saved as a lead (kind CHAT) for the team to follow up by email, and
 * flags the conversation unread so it shows in the admin inbox. Spam checks: a honeypot field, the request must come
 * from a real conversation, and at most three requests an hour per connection.
 */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return reply({ error: "Something went wrong. Please try again." }, 400);
  }
  if (clean(b.website, 200)) return reply({ ok: true }); // honeypot: bots fill every field

  const convo = conversationId(b.conversationId);
  const name = clean(b.name, 80);
  const email = clean(b.email, 200).toLowerCase();
  const location = clean(b.location, 80);
  if (!convo) return reply({ error: "Please send a message to Romi first." }, 400);
  if (!name) return reply({ error: "Please add your name." }, 400);
  if (!EMAIL_RE.test(email)) return reply({ error: "Please check your email address." }, 400);
  if (!location) return reply({ error: "Which place would you like more on?" }, 400);
  if (/https?:\/\/|www\./i.test(`${name} ${location}`)) return reply({ error: "Please leave out links." }, 400);

  const conversation = await prisma.chatConversation.findUnique({ where: { id: convo }, select: { id: true, pagePath: true } });
  if (!conversation) return reply({ error: "Please send a message to Romi first." }, 400);

  const ip = await ipHash();
  if (ip) {
    const recent = await prisma.lead.count({ where: { ipHash: ip, kind: "CHAT", createdAt: { gte: new Date(Date.now() - 3600_000) } } });
    if (recent >= 3) return reply({ error: "We've had a few requests from your connection. Please try again later." }, 429);
  }

  const dup = await prisma.lead.findFirst({
    where: { kind: "CHAT", email, toCity: location, createdAt: { gte: new Date(Date.now() - 86400_000) } },
    select: { id: true },
  });
  if (!dup) {
    const lead = await prisma.lead.create({
      data: {
        kind: "CHAT",
        name,
        email,
        toCity: location,
        notes: `Asked Romi to email more about ${location}.`,
        updatesConsent: b.updates === true,
        sourcePath: conversation.pagePath,
        chatConversationId: convo,
        ipHash: ip,
      },
    });
    // Email the visitor straight away: guides that fit what they asked Romi, and the matching free checklist.
    const asked = await prisma.chatMessage.findMany({ where: { conversationId: convo, role: "USER" }, orderBy: { createdAt: "desc" }, take: 6, select: { content: true } });
    const context = `${location} ${asked.map((m) => m.content).join(" ")}`;
    const guides = search(await loadGuides(), `${location} ${location} ${context}`, 3).map((h) => ({ title: h.guide.title, url: h.guide.url }));
    const place = /^your move$/i.test(location) ? "your move" : location;
    const sent = await sendEmail(romiEmail(email, name, place, guides, magnetFor(context)));
    if (sent) await prisma.lead.update({ where: { id: lead.id }, data: { emailedAt: new Date() } });
    if (b.updates === true) await syncContact(email, name);
  }
  await prisma.chatConversation.update({ where: { id: convo }, data: { read: false, lastMessageAt: new Date() } });
  return reply({ ok: true });
}
