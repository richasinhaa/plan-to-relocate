import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { MoveHelpForm } from "@/components/leads";
import { pageMetadata } from "@/lib/seo";
import { leadDestinations } from "@/lib/leads";
import { LEAD_SERVICES } from "@/lib/lead-options";

export const metadata: Metadata = pageMetadata({
  title: "Get free help planning your international move",
  description: "Tell us where you're moving and what you need, from movers and health insurance to a rental. We reply by email and only share your details if you ask.",
  path: "/get-relocation-help/",
});

const STEPS = [
  "Tell us where you're moving, when, and what you need help with.",
  "We read every request and reply by email with the official checks and guides that fit your move.",
  "If you tick the box, we pass your request to up to three providers we have checked on the official register for their field. Nobody else sees it.",
];

export default async function Page({ searchParams }: { searchParams: Promise<{ to?: string; service?: string }> }) {
  const { to, service } = await searchParams;
  const destinations = await leadDestinations();
  const svc = LEAD_SERVICES.some((s) => s.key === service) ? service : undefined;
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Get help with your move", path: "/get-relocation-help/" }]} />
      <PageHeader
        title="Get free help with your move"
        intro="Moving abroad means finding movers, insurance, a bank, a home and sometimes an immigration adviser you can trust. Tell us about your move and we'll point you in the right direction."
      />
      <div className="grid gap-10 pb-16 lg:grid-cols-[1.5fr_1fr]">
        <MoveHelpForm destinations={destinations} to={to} service={svc} />
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white/70 p-6">
            <h2 className="text-lg font-semibold">How it works</h2>
            <ol className="mt-4 space-y-4 text-sm text-slate-700">
              {STEPS.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white/70 p-6 text-sm text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">Our promises</h2>
            <ul className="mt-4 space-y-3">
              {[
                "It's free and there's no obligation.",
                "We never sell your details or share them without your permission.",
                "We don't give individual legal, tax, financial or immigration advice. For that, use a registered adviser.",
              ].map((t) => (
                <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{t}</li>
              ))}
            </ul>
            <p className="mt-4">
              Want to check a provider yourself first? See <Link href="/services/" className="font-semibold text-navy-900 underline">how to check relocation services</Link> or download our free <Link href="/relocation-planner/" className="font-semibold text-navy-900 underline">relocation planner</Link>.
            </p>
          </section>
        </div>
      </div>
    </Container>
  );
}
