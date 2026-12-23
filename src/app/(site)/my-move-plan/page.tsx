import Link from "next/link";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container } from "@/components/ui";
import { PlanBuilder } from "@/components/plan/plan-builder";
import { PlanList } from "@/components/plan/plan-list";
import { EmailPlanForm } from "@/components/plan/email-forms";
import { liveJourneys } from "@/lib/clusters";
import { ORIGINS, buildPlan, parsePlan, planQuery } from "@/lib/move-plan";
import { pageMetadata } from "@/lib/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const personal = parsePlan(await searchParams);
  // A built plan is one visitor's page: keep it out of search, and point to the main page.
  return pageMetadata({
    title: "My move plan: a step-by-step checklist for your move abroad",
    description: "Answer four questions and get your own step-by-step plan for moving abroad: the guides to read before you go, in your first weeks and as you settle in, with progress you can tick off.",
    path: "/my-move-plan/",
    noindex: Boolean(personal),
  });
}

export default async function MyMovePlan({ searchParams }: Props) {
  const plan = parsePlan(await searchParams);
  const destinations = (await liveJourneys()).filter((j) => j.kind === "destination").map((j) => ({ value: j.slug, label: j.name.replace(/^Moving to /, "") }));
  const built = plan ? await buildPlan(plan) : null;

  return (
    <Container>
      <Breadcrumbs items={[{ name: "My move plan", path: "/my-move-plan/" }]} />
      <div className="max-w-3xl">
        <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Free · no sign-up</div>
        <h1 className="mt-2 text-[2.3rem] font-bold leading-[1.06] tracking-tight text-navy-950 sm:text-5xl">My move plan</h1>
        <p className="mt-4 text-lg leading-relaxed text-slate-700">
          Answer four questions and we&apos;ll put the right journeys together into one plan: what to read before you go, in your first weeks and as you settle in. Tick
          guides off as you go.
        </p>
      </div>

      {built ? (
        <details className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 print:hidden">
          <summary className="cursor-pointer font-semibold text-navy-900">Change my answers</summary>
          <div className="mt-4">
            <PlanBuilder destinations={destinations} origins={ORIGINS} initial={plan!} />
          </div>
        </details>
      ) : (
        <div className="mt-8 max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
          <PlanBuilder destinations={destinations} origins={ORIGINS} />
        </div>
      )}

      {built && (
        <div id="plan" className="mt-10 grid scroll-mt-24 grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            {built.total ? (
              <PlanList phases={built.phases} />
            ) : (
              <p className="rounded-2xl bg-amber-50 p-4 text-amber-900">We don&apos;t have published guides for this plan yet. Try another destination, or see <Link href="/guides/" className="underline">all journeys</Link>.</p>
            )}
          </div>
          <aside className="space-y-6 print:hidden">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <EmailPlanForm plan={planQuery(plan!)} />
            </div>
            {built.journeys.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="font-semibold text-navy-900">Built from these journeys</div>
                <ul className="mt-3 space-y-2 text-sm">
                  {built.journeys.map((j) => (
                    <li key={j.slug}>
                      <Link href={`/guides/${j.slug}/`} className="text-navy-700 hover:text-orange-700 hover:underline">
                        {j.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs leading-relaxed text-slate-500">
              Your ticks are saved in this browser only. Guides are general information, not legal, tax or immigration advice: check the official sources each guide links to.
            </p>
          </aside>
        </div>
      )}
    </Container>
  );
}
