import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Reader } from "@prisma/client";
import { prisma } from "@/lib/db";

/**
 * Reader accounts: no passwords. A reader asks for a sign-in link, the link is good for 30 minutes and once, and
 * signing in sets a signed cookie for 90 days. Raising sessionVersion signs every device out.
 */
export const READER_COOKIE = "ptr_reader";
const DAYS = 90;
const secret = () => process.env.AUTH_SECRET || "dev-only-secret";
const sign = (v: string) => createHmac("sha256", secret()).update(`reader:${v}`).digest("base64url");

export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");
export const LINK_MINUTES = 30;

/** Only paths on this site, so a link can't send anyone elsewhere. */
export function safeNext(next: string | null | undefined, fallback = "/account/") {
  const n = String(next ?? "");
  return n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") && n.length < 600 ? n : fallback;
}

export async function setReaderCookie(r: Pick<Reader, "id" | "sessionVersion">) {
  const exp = Math.floor(Date.now() / 1000) + DAYS * 86400;
  const body = `${r.id}.${r.sessionVersion}.${exp}`;
  (await cookies()).set(READER_COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86400,
  });
}

export async function clearReaderCookie() {
  (await cookies()).delete(READER_COOKIE);
}

/** The signed-in reader, or null. */
export async function currentReader(): Promise<Reader | null> {
  const raw = (await cookies()).get(READER_COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [id, version, exp, mac] = parts;
  const want = Buffer.from(sign(`${id}.${version}.${exp}`));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  if (Number(exp) * 1000 < Date.now()) return null;
  const reader = await prisma.reader.findUnique({ where: { id } }).catch(() => null);
  if (!reader || String(reader.sessionVersion) !== version) return null;
  return reader;
}
