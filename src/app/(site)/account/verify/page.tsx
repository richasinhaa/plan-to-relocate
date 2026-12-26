import Link from "next/link";
import { LogIn } from "lucide-react";
import { Container } from "@/components/ui";
import { completeSignIn } from "@/lib/reader-actions";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Sign in", description: "Finish signing in to PlanToRelocate.", path: "/account/verify/", noindex: true });

/**
 * The page an emailed link opens. Signing in needs a click: some email apps open links to scan them, and a one-time
 * link opened by a scanner would otherwise be used up before the reader gets to it.
 */
export default async function Verify({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <Container>
      <div className="mx-auto max-w-md py-10 text-center sm:py-16">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><LogIn className="h-7 w-7" aria-hidden /></div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-navy-950">Sign in to PlanToRelocate</h1>
        {t ? (
          <>
            <p className="mt-3 text-slate-600">One tap and your move plan and saved results open on this device.</p>
            <form action={completeSignIn} className="mt-6">
              <input type="hidden" name="t" value={t} />
              <button className="w-full rounded-full bg-orange-600 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-orange-700">Sign in</button>
            </form>
          </>
        ) : (
          <p className="mt-3 text-slate-600">This link is missing its code. <Link href="/account/" className="underline">Ask for a new sign-in link</Link>.</p>
        )}
      </div>
    </Container>
  );
}
