import { createHash, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";

const salt = () => process.env.AUTH_SECRET ?? "";
const hash = (v: string) => createHash("sha256").update(`${v}|${salt()}`).digest("hex").slice(0, 32);

/** One-way hash of the visitor's IP address, used only for spam limits. */
export async function ipHash(): Promise<string | null> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "";
  return ip ? hash(ip) : null;
}

export const VISITOR_COOKIE = "ptr_vid";

/** Hash of this browser's random id, or null if it has none yet (read-only, for pages). */
export async function visitorHash(): Promise<string | null> {
  const id = (await cookies()).get(VISITOR_COOKIE)?.value;
  return id ? hash(id) : null;
}

/** Same, creating the cookie if needed. Only callable from a server action or route handler. */
export async function ensureVisitorHash(): Promise<string> {
  const jar = await cookies();
  let id = jar.get(VISITOR_COOKIE)?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    id = randomUUID();
    jar.set(VISITOR_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  return hash(id);
}
