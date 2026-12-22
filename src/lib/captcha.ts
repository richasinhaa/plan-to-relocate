import { headers } from "next/headers";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
let warned = false;

export const CAPTCHA_FAILED = "Please complete the security check above the button, then try again.";

/**
 * Checks the Cloudflare Turnstile token a form sent. Without TURNSTILE_SECRET_KEY (e.g. local development) forms
 * work without a captcha. If Cloudflare cannot be reached we let the submission through: the honeypot, time and
 * rate-limit checks still apply, and real people are never locked out by an outage.
 */
export async function captchaOk(fd: FormData): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (!warned && process.env.NODE_ENV === "production") console.warn("TURNSTILE_SECRET_KEY is not set: forms run without a captcha.");
    warned = true;
    return true;
  }
  const token = String(fd.get("cf-turnstile-response") ?? "");
  if (!token || token.length > 2048) return false;
  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? (h.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!data.success) console.info("Captcha rejected:", data["error-codes"]?.join(", "));
    return data.success === true;
  } catch (e) {
    console.error("Captcha check could not reach Cloudflare, allowing the submission:", (e as Error).message);
    return true;
  }
}
