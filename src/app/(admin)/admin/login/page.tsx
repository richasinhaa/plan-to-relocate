import { Logo } from "@/components/logo";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import type { Metadata } from "next";
import { signIn, currentUser } from "@/lib/auth";
import { captchaOk } from "@/lib/captcha";
import { Captcha } from "@/components/captcha";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/admin/");
  const { error } = await searchParams;
  async function login(fd: FormData) {
    "use server";
    if (!(await captchaOk(fd))) redirect("/admin/login/?error=captcha");
    try {
      await signIn("credentials", { email: fd.get("email"), password: fd.get("password"), redirectTo: "/admin/" });
    } catch (e) {
      if (e instanceof AuthError) {
        // Wrong email/password is CredentialsSignin; anything else is a server set-up problem (e.g. AUTH_SECRET missing).
        if (e.type === "CredentialsSignin") redirect("/admin/login/?error=1");
        console.error("Admin sign-in failed:", e.type, e.message);
        redirect("/admin/login/?error=setup");
      }
      throw e;
    }
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <form action={login} className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6">
        <Logo size="sm" />
        <h1 className="mt-6 text-xl font-bold">Sign in to admin</h1>
        {error === "setup" ? (
          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            Sign-in isn&apos;t set up on the server. Check that AUTH_SECRET is set in Railway, then redeploy.
          </p>
        ) : error === "captcha" ? (
          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">The security check didn&apos;t complete. Please try again.</p>
        ) : error ? (
          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">Email or password is incorrect.</p>
        ) : null}
        <label className="mt-5 block">
          <span className="text-sm font-medium">Email</span>
          <input name="email" type="email" required autoComplete="username" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
        </label>
        <label className="mt-4 block">
          <span className="text-sm font-medium">Password</span>
          <input name="password" type="password" required autoComplete="current-password" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
        </label>
        <Captcha className="mt-4" />
        <button type="submit" className="mt-6 w-full rounded-xl bg-orange-600 py-3 font-bold text-white hover:bg-orange-700">Sign in</button>
      </form>
    </div>
  );
}
