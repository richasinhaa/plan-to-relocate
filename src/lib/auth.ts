import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(creds) {
        const email = String(creds?.email ?? "").trim().toLowerCase();
        const password = String(creds?.password ?? "");
        if (!email || !password) return null;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.active || !user.passwordHash) return null;
        // Phones and password managers sometimes add a space at the end; accept the trimmed password too.
        const ok = (await bcrypt.compare(password, user.passwordHash)) || (password.trim() !== password && (await bcrypt.compare(password.trim(), user.passwordHash)));
        if (!ok) return null;
        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
  ],
});

export type SessionUser = { id: string; email: string; name?: string | null; role: Role };

export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user as (SessionUser & { id?: string }) | undefined;
  if (!u?.id || !u.role) return null;
  return u as SessionUser;
}

const RANK: Record<Role, number> = { WRITER: 1, FACT_CHECKER: 2, EDITOR: 3, ADMIN: 4 };

/** Permission checks used by every admin server action. */
export const can = {
  publish: (r: Role) => r === "ADMIN" || r === "EDITOR",
  editData: (r: Role) => r === "ADMIN" || r === "EDITOR",
  verifyData: (r: Role) => r === "ADMIN" || r === "EDITOR" || r === "FACT_CHECKER",
  review: (r: Role) => RANK[r] >= RANK.FACT_CHECKER,
  manageUsers: (r: Role) => r === "ADMIN",
  seeSubscriberBell: (r: Role) => r === "ADMIN",
  manageSettings: (r: Role) => r === "ADMIN",
  editDestinations: (r: Role) => r === "ADMIN" || r === "EDITOR",
};

export async function requireUser(check?: (r: Role) => boolean): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new Error("Not signed in");
  if (check && !check(u.role)) throw new Error("You do not have permission to do this");
  return u;
}
