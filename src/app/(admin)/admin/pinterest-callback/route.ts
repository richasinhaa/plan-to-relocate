import { cookies } from "next/headers";
import { can, currentUser } from "@/lib/auth";
import { connect } from "@/lib/pinterest";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const back = (q: string) => Response.redirect(absoluteUrl(`/admin/pinterest/?${q}`), 302);

/** Pinterest sends the admin back here after they allow access. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || !can.manageSettings(user.role)) return new Response("Not allowed", { status: 403 });
  const q = new URL(req.url).searchParams;
  const jar = await cookies();
  const expected = jar.get("ptr_pin_state")?.value;
  jar.delete({ name: "ptr_pin_state", path: "/admin/" });
  if (q.get("error")) return back(`error=${encodeURIComponent("Pinterest access wasn't allowed.")}`);
  const code = q.get("code");
  if (!code || !expected || q.get("state") !== expected) return back(`error=${encodeURIComponent("That sign-in link expired. Try Connect again.")}`);
  try {
    await connect(code, absoluteUrl("/admin/pinterest-callback/"));
    return back("connected=1");
  } catch (e) {
    return back(`error=${encodeURIComponent((e as Error).message)}`);
  }
}
