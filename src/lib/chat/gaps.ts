import { sendEmail } from "@/lib/email";
import { absoluteUrl } from "@/lib/site";

/** Places Romi flagged with [[gap:Place]]: asked about by a visitor, but the site has no page or guide for them. */
export const gapsIn = (text: string) => [...text.matchAll(/\[\[gap:\s*([^\]\n]{1,80})\]\]/g)].map((m) => m[1].trim());

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const recent = new Map<string, number>();
const QUIET_MS = 6 * 3600_000; // one email per place per 6 hours per server, so a busy topic doesn't flood the inbox

/** Emails the team that visitors want a place the site doesn't cover yet. */
export async function notifyGaps(places: string[], question: string, chatId: string) {
  const to = process.env.ENQUIRY_EMAIL || process.env.ADMIN_EMAIL;
  if (!to) return;
  for (const place of places) {
    const key = place.toLowerCase();
    if (Date.now() - (recent.get(key) ?? 0) < QUIET_MS) continue;
    recent.set(key, Date.now());
    const chat = absoluteUrl(`/admin/chats/${chatId}/`);
    await sendEmail({
      to,
      internal: true,
      subject: `Romi: a visitor asked about ${place}, which we don't cover yet`,
      html: `<div style="font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#0b2239">
<p>A visitor asked Romi about <b>${esc(place)}</b>. The site has no guide or page for it yet, so this could be worth writing.</p>
<blockquote style="margin:0;padding:12px 16px;background:#f8fafc;border-left:4px solid #ea580c;white-space:pre-wrap">${esc(question.slice(0, 1000))}</blockquote>
<p><a href="${esc(chat)}">Read the chat</a></p></div>`,
      text: `A visitor asked Romi about ${place}, which the site doesn't cover yet.\n\n"${question.slice(0, 1000)}"\n\nRead the chat: ${chat}`,
    });
  }
}
