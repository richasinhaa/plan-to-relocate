import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, Compass, LogOut, MonitorSmartphone, Stamp, Trash2 } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container } from "@/components/ui";
import { SignInForm } from "@/components/account/sign-in-form";
import { currentReader } from "@/lib/reader";
import { deleteAccount, forgetPlan, signOut, signOutEverywhere } from "@/lib/reader-actions";
import { buildPlan, parsePlan } from "@/lib/move-plan";
import { getCluster } from "@/lib/clusters";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Your account: your move plan and saved results",
  description: "Sign in with an emailed link to keep your move plan, ticked steps and tool results on every device.",
  path: "/account/",
  noindex: true,
});

const LINK_MSG: Record<string, string> = {
  expired: "That sign-in link has expired. Links work for 30 minutes: ask for a new one below.",
  used: "That sign-in link has already been used. Ask for a new one below.",
  invalid: "That sign-in link isn't valid. Ask for a new one below.",
};
const SIGNED_MSG: Record<string, string> = { out: "You're signed out.", deleted: "Your account and everything saved in it have been deleted." };

type Props = { searchParams: Promise<{ link?: string; signed?: string }> };

export default async function Account({ searchParams }: Props) {
  const { link, signed } = await searchParams;
  const reader = await currentReader();
  const notice = (link && LINK_MSG[link]) || (signed && SIGNED_MSG[signed]);

  if (!reader)
    return (
      <Container>
        <Breadcrumbs items={[{ name: "Your account", path: "/account/" }]} />
        <div className="mx-auto max-w-2xl">
          {notice && <p className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">{notice}</p>}
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Free · no password</div>
          <h1 className="mt-2 text-[2.2rem] font-bold leading-[1.06] tracking-tight text-navy-950 sm:text-5xl">Keep your move plan on every device</h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-700">
            Sign in with a link we email you. Your plan, the steps you&apos;ve ticked and your tool results are saved, so you can plan on your laptop and
            check things off on your phone.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              { icon: ClipboardCheck, t: "Your move plan", d: "Dated steps and your progress, wherever you open it." },
              { icon: MonitorSmartphone, t: "Phone and laptop", d: "Tick a step on one, see it done on the other." },
              { icon: Compass, t: "Your country shortlist", d: "Your “Where should I move?” results, kept." },
              { icon: Stamp, t: "Your visa routes", d: "The routes you checked, with the official links." },
            ].map(({ icon: Icon, t, d }) => (
              <li key={t} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" aria-hidden />
                <div>
                  <div className="font-semibold text-navy-900">{t}</div>
                  <div className="text-sm text-slate-600">{d}</div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 rounded-3xl border border-orange-200 bg-linear-to-br from-orange-50 to-white p-5 sm:p-6">
            <div className="mb-3 font-semibold text-navy-900">Get your sign-in link</div>
            <SignInForm />
          </div>
        </div>
      </Container>
    );

  const plan = reader.plan ? parsePlan(Object.fromEntries(new URLSearchParams(reader.plan))) : null;
  const built = plan ? await buildPlan(plan) : null;
  const ids = built ? built.phases.flatMap((p) => p.tasks.map((t) => t.id)) : [];
  const ticked = ids.filter((id) => reader.done.includes(id)).length;
  const pct = ids.length ? Math.round((ticked / ids.length) * 100) : 0;
  const dest = plan ? (getCluster(plan.to)?.name.replace(/^Moving to /, "") ?? "your destination") : null;
  const when = plan?.when ? new Date(`${plan.when}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }) : null;
  const quiz = reader.quiz as { top?: { slug: string; name: string; score: number }[]; at?: string } | null;
  const visa = reader.visa as { country?: string; countryName?: string; routes?: { name: string; url: string }[]; at?: string } | null;
  const btn = "inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600";

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Your account", path: "/account/" }]} />
      <div className="max-w-3xl">
        <h1 className="text-[2.2rem] font-bold leading-[1.06] tracking-tight text-navy-950 sm:text-5xl">Welcome back{reader.name ? `, ${reader.name.split(/\s+/)[0]}` : ""}</h1>
        <p className="mt-3 text-slate-600">Signed in as {reader.email}. Everything here is saved to your account.</p>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="acc-plan">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-orange-700"><ClipboardCheck className="h-4 w-4" aria-hidden /> Your move plan</div>
            {built && built.total ? (
              <>
                <h2 id="acc-plan" className="mt-2 text-2xl font-bold text-navy-950">Moving to {dest}{when ? `, ${when}` : ""}</h2>
                <div className="mt-4">
                  <div className="flex justify-between text-sm"><span className="font-semibold text-navy-900">{ticked} of {ids.length} steps done</span><span className="text-slate-500">{pct}%</span></div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
                </div>
                {(() => {
                  const next = built.phases.flatMap((p) => p.tasks).find((t) => !reader.done.includes(t.id));
                  return next ? <p className="mt-4 text-sm text-slate-700"><span className="font-semibold text-navy-900">Next up:</span> {next.title} <span className="text-slate-500">({next.due.toLowerCase()})</span></p> : <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Every step is ticked. Good luck with the move!</p>;
                })()}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link href={`/my-move-plan/?${reader.plan}#plan`} className={btn}>Continue my plan <ArrowRight className="h-4 w-4" aria-hidden /></Link>
                  <form action={forgetPlan}><button className="text-sm text-slate-500 underline hover:text-red-700">Remove this plan</button></form>
                </div>
              </>
            ) : (
              <>
                <h2 id="acc-plan" className="mt-2 text-2xl font-bold text-navy-950">No plan saved yet</h2>
                <p className="mt-2 text-slate-600">Answer four questions and get a dated to-do list for your move. It saves here automatically.</p>
                <Link href="/my-move-plan/" className={`${btn} mt-4`}>Build my move plan <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </>
            )}
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <section className="rounded-3xl border border-slate-200 bg-white p-5" aria-labelledby="acc-quiz">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-orange-700"><Compass className="h-4 w-4" aria-hidden /> Your shortlist</div>
              {quiz?.top?.length ? (
                <>
                  <h2 id="acc-quiz" className="sr-only">Your country shortlist</h2>
                  <ol className="mt-3 space-y-2">
                    {quiz.top.slice(0, 3).map((c, i) => (
                      <li key={c.slug} className="flex items-center justify-between gap-2"><span className="font-semibold text-navy-900">{i + 1}. {c.name}</span><span className="text-sm tabular-nums text-slate-500">{c.score}% match</span></li>
                    ))}
                  </ol>
                  <Link href="/tools/where-should-i-move-quiz/" className="mt-4 inline-block text-sm font-semibold text-orange-700 hover:underline">Retake the quiz →</Link>
                </>
              ) : (
                <>
                  <h2 id="acc-quiz" className="mt-2 text-lg font-bold text-navy-950">Not sure where to go?</h2>
                  <p className="mt-1 text-sm text-slate-600">Eight questions, a shortlist of countries that fit you.</p>
                  <Link href="/tools/where-should-i-move-quiz/" className="mt-3 inline-block text-sm font-semibold text-orange-700 hover:underline">Take the quiz →</Link>
                </>
              )}
            </section>
            <section className="rounded-3xl border border-slate-200 bg-white p-5" aria-labelledby="acc-visa">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-orange-700"><Stamp className="h-4 w-4" aria-hidden /> Your visa routes</div>
              {visa?.routes?.length ? (
                <>
                  <h2 id="acc-visa" className="mt-2 text-lg font-bold text-navy-950">{visa.countryName}</h2>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {visa.routes.slice(0, 4).map((r) => (
                      <li key={r.name}><a href={r.url} target="_blank" rel="noopener" className="text-navy-700 underline hover:text-orange-700">{r.name}</a></li>
                    ))}
                  </ul>
                  <Link href={`/tools/work-visa-finder/${visa.country ? `?country=${visa.country}` : ""}`} className="mt-3 inline-block text-sm font-semibold text-orange-700 hover:underline">Check again →</Link>
                </>
              ) : (
                <>
                  <h2 id="acc-visa" className="mt-2 text-lg font-bold text-navy-950">Which work visa fits you?</h2>
                  <p className="mt-1 text-sm text-slate-600">See the routes you could apply for, from official criteria.</p>
                  <Link href="/tools/work-visa-finder/" className="mt-3 inline-block text-sm font-semibold text-orange-700 hover:underline">Find my visa route →</Link>
                </>
              )}
            </section>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5">
            <div className="font-semibold text-navy-900">Planning tools</div>
            <Link href="/tools/" className="mt-2 inline-block text-sm font-semibold text-orange-700 hover:underline">All calculators and tools →</Link>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 text-sm">
            <div className="font-semibold text-navy-900">Account</div>
            <form action={signOut} className="mt-3"><button className="inline-flex items-center gap-2 text-navy-900 hover:underline"><LogOut className="h-4 w-4" aria-hidden /> Sign out</button></form>
            <form action={signOutEverywhere} className="mt-2"><button className="inline-flex items-center gap-2 text-slate-600 hover:underline"><MonitorSmartphone className="h-4 w-4" aria-hidden /> Sign out on every device</button></form>
            <details className="mt-3">
              <summary className="inline-flex cursor-pointer items-center gap-2 text-slate-600 hover:text-red-700"><Trash2 className="h-4 w-4" aria-hidden /> Delete my account</summary>
              <p className="mt-2 text-slate-600">This deletes your saved plan, ticks and results. To stop our emails, use the unsubscribe link in any email.</p>
              <form action={deleteAccount} className="mt-2"><button className="rounded-full bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700">Yes, delete everything</button></form>
            </details>
          </div>
        </aside>
      </div>
    </Container>
  );
}
