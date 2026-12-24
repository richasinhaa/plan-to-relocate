import { prisma } from "@/lib/db";

/**
 * Pinning guides straight from the admin with Pinterest's API (v5): the pin gets our title, description and a board
 * named after the guide's category, which Pinterest's Save link can't set.
 * Needs PINTEREST_APP_ID and PINTEREST_APP_SECRET (developers.pinterest.com → My apps) and a one-time "Connect".
 */
const API = "https://api.pinterest.com/v5";
export const PINTEREST_SCOPES = "boards:read,boards:write,pins:read,pins:write,user_accounts:read";

export const pinterestConfigured = () => Boolean(process.env.PINTEREST_APP_ID && process.env.PINTEREST_APP_SECRET);

const basic = () => `Basic ${Buffer.from(`${process.env.PINTEREST_APP_ID}:${process.env.PINTEREST_APP_SECRET}`).toString("base64")}`;

type TokenReply = { access_token: string; refresh_token?: string; expires_in: number; refresh_token_expires_in?: number };

async function tokenRequest(body: Record<string, string>): Promise<TokenReply> {
  const r = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { Authorization: basic(), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  if (!r.ok) throw new Error(`Pinterest sign-in failed (${r.status}): ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

async function save(t: TokenReply, username?: string | null) {
  const now = Date.now();
  const data = {
    accessToken: t.access_token,
    ...(t.refresh_token ? { refreshToken: t.refresh_token } : {}),
    expiresAt: new Date(now + t.expires_in * 1000),
    ...(t.refresh_token_expires_in ? { refreshExpiresAt: new Date(now + t.refresh_token_expires_in * 1000) } : {}),
    ...(username !== undefined ? { username } : {}),
  };
  await prisma.pinterestConnection.upsert({
    where: { id: "main" },
    create: { refreshToken: t.refresh_token ?? "", ...data },
    update: data,
  });
}

export function authorizeUrl(redirectUri: string, state: string) {
  const q = new URLSearchParams({ client_id: process.env.PINTEREST_APP_ID!, redirect_uri: redirectUri, response_type: "code", scope: PINTEREST_SCOPES, state });
  return `https://www.pinterest.com/oauth/?${q}`;
}

/** After the admin approves on Pinterest: swap the code for tokens and remember the account. */
export async function connect(code: string, redirectUri: string) {
  const t = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri, continuous_refresh: "true" });
  let username: string | null = null;
  const me = await fetch(`${API}/user_account`, { headers: { Authorization: `Bearer ${t.access_token}` } });
  if (me.ok) username = ((await me.json()) as { username?: string }).username ?? null;
  await save(t, username);
}

export async function connection() {
  return prisma.pinterestConnection.findUnique({ where: { id: "main" } });
}

/** A working access token, refreshed when it has under a week left (refreshing also renews the refresh token). */
async function token(): Promise<string> {
  const c = await connection();
  if (!c) throw new Error("Pinterest isn't connected yet.");
  if (c.expiresAt.getTime() - Date.now() > 7 * 86400_000) return c.accessToken;
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: c.refreshToken });
  await save(t);
  return t.access_token;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API}${path}`, { ...init, headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json", ...init?.headers } });
  if (!r.ok) {
    const body = await r.text();
    let msg = body.slice(0, 200);
    try { msg = (JSON.parse(body) as { message?: string }).message ?? msg; } catch {}
    throw new Error(`Pinterest said: ${msg} (${r.status})`);
  }
  return r.json() as Promise<T>;
}

/** The board with this name, made if it doesn't exist yet. */
async function boardId(name: string): Promise<string> {
  let bookmark: string | undefined;
  do {
    const page = await api<{ items: { id: string; name: string }[]; bookmark?: string | null }>(`/boards?page_size=250${bookmark ? `&bookmark=${encodeURIComponent(bookmark)}` : ""}`);
    const hit = page.items.find((b) => b.name.trim().toLowerCase() === name.trim().toLowerCase());
    if (hit) return hit.id;
    bookmark = page.bookmark ?? undefined;
  } while (bookmark);
  const made = await api<{ id: string }>("/boards", { method: "POST", body: JSON.stringify({ name, privacy: "PUBLIC" }) });
  return made.id;
}

const cut = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);

/** Pin one guide: our pin image, the guide title and meta description, linked to the guide, on its category's board. */
export async function createPin(p: { board: string; title: string; description: string; link: string; imageUrl: string; alt: string }) {
  const board_id = await boardId(p.board);
  const pin = await api<{ id: string }>("/pins", {
    method: "POST",
    body: JSON.stringify({
      board_id,
      title: cut(p.title, 100),
      description: cut(p.description, 500),
      link: p.link,
      alt_text: cut(p.alt, 500),
      media_source: { source_type: "image_url", url: p.imageUrl },
    }),
  });
  return pin.id;
}
