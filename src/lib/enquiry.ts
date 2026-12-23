import { sendEmail } from "@/lib/email";
import { absoluteUrl } from "@/lib/site";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Emails the team about a new enquiry, so nobody has to watch Admin → Messages. Goes to ENQUIRY_EMAIL, or else
 * ADMIN_EMAIL. Reply-to is the visitor, so replying from the inbox answers them directly.
 */
export async function notifyTeam(e: { name: string; email: string; topic: string; message: string; from?: string | null; chatId?: string }) {
  const to = process.env.ENQUIRY_EMAIL || process.env.ADMIN_EMAIL;
  if (!to) return false;
  const admin = absoluteUrl(e.chatId ? `/admin/chats/${e.chatId}/` : "/admin/messages/");
  return sendEmail({
    to,
    replyTo: e.email,
    subject: `New enquiry (${e.topic}) from ${e.name}`,
    html: `<div style="font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#0b2239">
<p><b>${esc(e.name)}</b> &lt;${esc(e.email)}&gt; sent an enquiry (${esc(e.topic)})${e.from ? ` from ${esc(e.from)}` : ""}:</p>
<blockquote style="margin:0;padding:12px 16px;background:#f8fafc;border-left:4px solid #ea580c;white-space:pre-wrap">${esc(e.message)}</blockquote>
<p>Reply to this email to answer them. <a href="${esc(admin)}">${e.chatId ? "Read the chat" : "Open Messages"}</a></p></div>`,
    text: `${e.name} <${e.email}> sent an enquiry (${e.topic})${e.from ? ` from ${e.from}` : ""}:\n\n${e.message}\n\nReply to this email to answer them. ${admin}`,
    internal: true,
  });
}
