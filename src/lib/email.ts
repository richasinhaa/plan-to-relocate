import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

/**
 * Sends email through Resend (https://resend.com). Needs RESEND_API_KEY and EMAIL_FROM, an address on a domain
 * verified in Resend, e.g. "Romi at PlanToRelocate <hello@plantorelocate.com>". Without them nothing is sent and
 * the signup still works: the visitor downloads the checklist on the page and the lead is saved as usual.
 * RESEND_AUDIENCE_ID (optional) also adds newsletter subscribers to a Resend audience, for Broadcasts.
 */
const base = () => (process.env.RESEND_BASE_URL ?? "https://api.resend.com").replace(/\/+$/, "");
export const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
let warned = false;

async function resend(path: string, method: string, body: unknown) {
  const res = await fetch(`${base()}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Resend ${method} ${path}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json().catch(() => ({}));
}

/** One-way token so unsubscribe links can't be forged for other addresses. */
export function unsubscribeToken(email: string) {
  return createHmac("sha256", `${process.env.AUTH_SECRET ?? ""}:unsubscribe`).update(email.toLowerCase()).digest("base64url").slice(0, 32);
}
export function tokenOk(email: string, token: string) {
  const a = Buffer.from(unsubscribeToken(email));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
const unsubQuery = (email: string) => `?e=${encodeURIComponent(email)}&t=${unsubscribeToken(email)}`;
/** The page a reader opens from the email's footer link. */
export const unsubscribeUrl = (email: string) => absoluteUrl(`/unsubscribe/${unsubQuery(email)}`);
/** Where mail apps send one-click unsubscribes. */
const oneClickUrl = (email: string) => absoluteUrl(`/api/unsubscribe/${unsubQuery(email)}`);

/** Sends one email; returns true if Resend accepted it. Never throws: a failed email must not fail the signup. */
export async function sendEmail(m: { to: string; subject: string; html: string; text: string; replyTo?: string; internal?: boolean }): Promise<boolean> {
  return (await trySend(m)) === null;
}

/** Sends one email; returns null on success, or why it failed in plain words. Never throws. */
async function trySend(m: { to: string; subject: string; html: string; text: string; replyTo?: string; internal?: boolean }): Promise<string | null> {
  if (!emailReady()) {
    if (!warned) console.warn("RESEND_API_KEY or EMAIL_FROM is not set: signup emails are not sent.");
    warned = true;
    return "RESEND_API_KEY or EMAIL_FROM is not set in Railway Variables.";
  }
  const unsub = oneClickUrl(m.to);
  try {
    await resend("/emails", "POST", {
      from: process.env.EMAIL_FROM,
      to: [m.to],
      subject: m.subject,
      html: m.html,
      text: m.text,
      reply_to: m.replyTo || process.env.EMAIL_REPLY_TO || undefined,
      // Team notifications are not marketing: no unsubscribe header.
      headers: m.internal ? undefined : { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
    return null;
  } catch (e) {
    const msg = (e as Error).message;
    console.error("Email not sent:", msg);
    return explainResendError(msg);
  }
}

/** Turns Resend's error text into what to change. Exported for tests. */
export function explainResendError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("http 401") || m.includes("api key is invalid") || m.includes("missing api key"))
    return "Resend rejected the API key: create a new key in Resend (Sending access) and paste it into RESEND_API_KEY in Railway.";
  if (m.includes("testing emails") || m.includes("your own email"))
    return "Resend is in test mode: EMAIL_FROM uses resend.dev or an unverified domain, so it only delivers to your Resend login address. Verify plantorelocate.com in Resend → Domains and use an address on it in EMAIL_FROM.";
  if (m.includes("domain is not verified") || m.includes("not verified"))
    return "The domain in EMAIL_FROM is not verified in Resend: open Resend → Domains, add the DNS records it shows in Cloudflare, and wait for Verified.";
  if (m.includes("invalid `from`") || m.includes("from field"))
    return 'EMAIL_FROM is not a valid sender: use the form PlanToRelocate <hello@plantorelocate.com>, with no extra quotes.';
  if (m.includes("http 429")) return "Resend's sending limit was reached: wait and try again, or check your Resend plan.";
  if (m.includes("timeout") || m.includes("aborted") || m.includes("fetch failed")) return "Resend could not be reached from the server just now: try again in a minute.";
  return `Resend refused the email: ${msg}`;
}

/** What is configured, without revealing secrets. */
export function emailConfig() {
  const from = process.env.EMAIL_FROM?.trim() || null;
  return {
    apiKey: Boolean(process.env.RESEND_API_KEY),
    from,
    fromDomain: from?.match(/@([^>\s]+)/)?.[1]?.toLowerCase() ?? null,
    teamInbox: process.env.ENQUIRY_EMAIL || process.env.ADMIN_EMAIL || null,
    audience: Boolean(process.env.RESEND_AUDIENCE_ID),
  };
}

/** Sends a test email for Admin → Settings; returns null on success or the reason it failed. */
export function sendTestEmail(to: string) {
  return trySend({
    to,
    subject: `${SITE_NAME}: test email`,
    html: `<p>This is a test email from ${SITE_NAME} Admin → Settings. If you can read it, signup and enquiry emails can be sent.</p>`,
    text: `This is a test email from ${SITE_NAME} Admin → Settings. If you can read it, signup and enquiry emails can be sent.`,
    internal: true,
  });
}

/** Adds (or re-subscribes) a newsletter contact in the Resend audience, if one is configured. */
export async function syncContact(email: string, name?: string | null, unsubscribed = false) {
  const audience = process.env.RESEND_AUDIENCE_ID;
  if (!audience || !process.env.RESEND_API_KEY) return;
  try {
    if (unsubscribed) await resend(`/audiences/${audience}/contacts/${encodeURIComponent(email)}`, "PATCH", { unsubscribed: true });
    else await resend(`/audiences/${audience}/contacts`, "POST", { email, first_name: name?.split(" ")[0] || undefined, unsubscribed: false });
  } catch (e) {
    console.error("Resend audience not updated:", (e as Error).message);
  }
}

/** Stops all marketing email to an address: every lead with it loses its updates consent. */
export async function unsubscribe(email: string) {
  const e = email.toLowerCase();
  const { count } = await prisma.lead.updateMany({ where: { email: e, updatesConsent: true }, data: { updatesConsent: false } });
  // Unsubscribing also stops every journey email course.
  await prisma.courseEnrollment.updateMany({ where: { email: e, active: true }, data: { active: false } });
  await syncContact(e, null, true);
  return count;
}

export { SITE_NAME };
