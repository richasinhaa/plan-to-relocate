import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { can, currentUser } from "@/lib/auth";
import { authorizeUrl, pinterestConfigured } from "@/lib/pinterest";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Sends the admin to Pinterest to allow PlanToRelocate to make boards and pins on their account. */
export async function GET() {
  const user = await currentUser();
  if (!user || !can.manageSettings(user.role)) return new Response("Not allowed", { status: 403 });
  if (!pinterestConfigured()) return Response.redirect(absoluteUrl("/admin/pinterest/?error=Add+PINTEREST_APP_ID+and+PINTEREST_APP_SECRET+in+Railway+first"), 302);
  const state = randomBytes(16).toString("hex");
  (await cookies()).set("ptr_pin_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/admin/", maxAge: 600 });
  return Response.redirect(authorizeUrl(absoluteUrl("/admin/pinterest-callback/"), state), 302);
}
