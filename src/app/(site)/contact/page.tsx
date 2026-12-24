import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, Clock, FileWarning, Handshake, LifeBuoy, Lock, Mail, MessageCircle, Search, type LucideIcon } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container } from "@/components/ui";
import { staticPage } from "@/content/pages";
import { staticMetadata } from "../_components/static-page";
import { ContactForm } from "./contact-form";

export const metadata = staticMetadata("contact");

/** What people write to us about. The value is the form's topic; each card preselects it. */
const REASONS: { topic: string; icon: LucideIcon; title: string; text: string; link?: { href: string; label: string } }[] = [
  { topic: "Correction", icon: FileWarning, title: "Report a mistake", text: "Spotted a figure or rule that's wrong or out of date? Send the page link and, if you can, a source.", link: { href: "/corrections/", label: "Corrections policy" } },
  { topic: "Listing request", icon: Building2, title: "List your business", text: "Licensed relocation businesses can ask to join our services directory. Include your registration number.", link: { href: "/services/", label: "Services directory" } },
  { topic: "Advertising", icon: Handshake, title: "Partnerships and advertising", text: "Sponsorships, affiliate programs and advertising. Paid placements are always labeled.", link: { href: "/how-we-make-money/", label: "How we make money" } },
  { topic: "Privacy request", icon: Lock, title: "Privacy request", text: "Access or delete your personal data, or unsubscribe from our emails.", link: { href: "/privacy-policy/", label: "Privacy policy" } },
  { topic: "Editorial", icon: BadgeCheck, title: "Our guides and data", text: "Questions about a guide, where a number comes from or how we research.", link: { href: "/methodology/", label: "How we research" } },
  { topic: "General", icon: MessageCircle, title: "Anything else", text: "Ideas for a guide, feedback on the site, or just to say hello." },
];

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string; page?: string }> }) {
  const { topic, page } = await searchParams;
  const p = staticPage("contact")!;
  return (
    <Container>
      <Breadcrumbs items={[{ name: p.title, path: "/contact/" }]} />

      <div className="max-w-2xl pb-6 pt-2 sm:pb-10">
        <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Contact us</div>
        <h1 className="mt-2 text-[2.3rem] font-bold leading-[1.06] tracking-tight text-navy-950 sm:text-5xl">Talk to the PlanToRelocate team</h1>
        <p className="mt-4 text-lg leading-relaxed text-slate-700">Corrections, partnerships, listings or a question about a guide: a real person reads every message and replies by email.</p>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-orange-600" aria-hidden /> Reply within five working days</span>
          <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4 text-orange-600" aria-hidden /> Answered by email, no phone calls</span>
        </div>
      </div>

      <div className="grid gap-8 pb-16 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
        <div id="contact-form" className="scroll-mt-28">
          {/* key: a new topic from a card resets the form to that topic */}
          <ContactForm key={topic ?? ""} topic={topic} page={page} />
        </div>

        <aside className="space-y-6">
          <div>
            <h2 className="text-lg font-bold text-navy-950">What can we help with?</h2>
            <p className="mt-1 text-sm text-slate-600">Pick one and the form is set up for it.</p>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {REASONS.map((r) => {
                const active = topic === r.topic;
                return (
                  <li key={r.topic} className={`relative rounded-2xl border bg-white p-4 transition ${active ? "border-orange-300 ring-2 ring-orange-100" : "border-slate-200/80 hover:border-orange-200"}`}>
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
                        <r.icon className="h-[18px] w-[18px]" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <Link href={`/contact/?topic=${encodeURIComponent(r.topic)}#contact-form`} className="font-semibold text-navy-950 after:absolute after:inset-0 hover:text-orange-700">
                          {r.title}
                        </Link>
                        <p className="mt-0.5 text-sm leading-snug text-slate-600">{r.text}</p>
                        {r.link && (
                          <Link href={r.link.href} className="relative mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-orange-700">
                            {r.link.label} <ArrowRight className="h-3 w-3" aria-hidden />
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5">
            <h2 className="font-semibold text-navy-950">Planning your own move?</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">
              We can&apos;t give personal advice on visas, tax or immigration. These will get you an answer faster:
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/get-relocation-help/" className="inline-flex items-center gap-2 font-semibold text-navy-900 hover:text-orange-700">
                  <LifeBuoy className="h-4 w-4 text-orange-600" aria-hidden /> Get matched with a relocation service
                </Link>
              </li>
              <li>
                <Link href="/my-move-plan/" className="inline-flex items-center gap-2 font-semibold text-navy-900 hover:text-orange-700">
                  <BadgeCheck className="h-4 w-4 text-orange-600" aria-hidden /> Build your move plan
                </Link>
              </li>
              <li>
                <Link href="/search/" className="inline-flex items-center gap-2 font-semibold text-navy-900 hover:text-orange-700">
                  <Search className="h-4 w-4 text-orange-600" aria-hidden /> Search our guides
                </Link>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </Container>
  );
}
