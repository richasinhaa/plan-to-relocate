import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed download links: a file or a plan is only served with the key we hand out after someone gives their name
 * and email (on the page, or in the email we send them). The key is tied to the file, so it works for as long as
 * the email does.
 */
const secret = () => process.env.AUTH_SECRET || "dev-only-secret";

export const signKey = (value: string) => createHmac("sha256", secret()).update(`dl:${value}`).digest("base64url").slice(0, 24);

export function checkKey(value: string, key: string | null | undefined): boolean {
  if (!key) return false;
  const a = Buffer.from(signKey(value));
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}
