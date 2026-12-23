import { prisma } from "@/lib/db";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The conversation id the browser sent, if it is a well-formed UUID. */
export function conversationId(v: unknown): string | null {
  return typeof v === "string" && UUID.test(v) ? v.toLowerCase() : null;
}

/** A site-relative page path, if it looks like one. */
export function pagePath(v: unknown): string | null {
  return typeof v === "string" && /^\/[^\s]{0,300}$/.test(v) && !v.startsWith("//") ? v : null;
}

/**
 * Saves the visitor's message and flags the conversation unread for the admin inbox. Logging never breaks the chat:
 * any database error is reported and swallowed.
 */
export async function logUserMessage(id: string, content: string, path: string | null, ipHash: string | null) {
  try {
    const now = new Date();
    await prisma.chatConversation.upsert({
      where: { id },
      create: { id, pagePath: path, ipHash, messageCount: 1, lastMessageAt: now, read: false },
      update: { messageCount: { increment: 1 }, lastMessageAt: now, read: false },
    });
    await prisma.chatMessage.create({ data: { conversationId: id, role: "USER", content, pagePath: path } });
  } catch (err) {
    console.error("chat log (user) failed", err);
  }
}

export async function logAssistantMessage(id: string, content: string) {
  try {
    await prisma.$transaction([
      prisma.chatMessage.create({ data: { conversationId: id, role: "ASSISTANT", content } }),
      prisma.chatConversation.update({ where: { id }, data: { messageCount: { increment: 1 } } }),
    ]);
  } catch (err) {
    console.error("chat log (assistant) failed", err);
  }
}
