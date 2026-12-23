import { tokenOk, unsubscribe } from "@/lib/email";

/** One-click unsubscribe (RFC 8058): mail apps POST here using the List-Unsubscribe header in our emails. */
export async function POST(req: Request) {
  const u = new URL(req.url);
  const email = (u.searchParams.get("e") ?? "").toLowerCase();
  if (!email || !tokenOk(email, u.searchParams.get("t") ?? "")) return new Response("Invalid link", { status: 400 });
  await unsubscribe(email);
  return new Response("Unsubscribed", { status: 200 });
}
