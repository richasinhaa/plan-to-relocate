import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Briefcase, CalendarCheck, Calculator, Compass, Globe2, Map, Quote, Scale } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

const FACTS = [
  { icon: Globe2, text: "Has lived in several countries and been through the move herself" },
  { icon: Briefcase, text: "More than a decade building consumer and healthtech products, including at Practo and J.P. Morgan" },
  { icon: Compass, text: "Founder of Miro Fertility, a guide for people making fertility decisions" },
  { icon: BadgeCheck, text: "Advisor to early-stage founders working on product-market fit" },
];

/** How the site was thought through, in the founder's words. */
const PRINCIPLES = [
  {
    title: "Start with the decision, not the destination",
    text: "Most relocation content assumes you've already decided. The hardest part comes earlier: is this country right for us, and can we afford it? So every journey begins there.",
  },
  {
    title: "A clear path, but no hoops",
    text: "A move happens in stages, so each country has a journey from deciding to settling in. But if you only need one answer, the guide you land on gives it to you in full.",
  },
  {
    title: "Show where every number comes from",
    text: "Rents, visa fees and tax rules change. A figure without a source and a date isn't something you can plan around, so ours always have both.",
  },
];

const DIFFERENT = [
  { icon: Map, title: "Country journeys", text: "The same seven stages for every country, from \"is it right for me?\" to building a life there." },
  { icon: CalendarCheck, title: "Dated, official figures", text: "Costs and rules come from government and official sources, each with the date it was checked." },
  { icon: Calculator, title: "Tools that show their working", text: "Calculators and a dated move plan that show their assumptions, so you can change what doesn't fit." },
  { icon: Scale, title: "Nothing pay-to-play", text: "No company can pay to change what a guide says, and listings and ads are always labeled." },
];

/** The About page's founder section: who started PlanToRelocate, why, how it was thought through and what's different. */
export function Founder() {
  return (
    <section aria-labelledby="founder" className="my-12 overflow-hidden rounded-[2rem] border border-slate-200/80 bg-linear-to-br from-orange-50/70 via-white to-sky-50/60 shadow-[0_24px_60px_-34px_rgb(2_30_57/0.35)] sm:my-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Richa Sinha",
          jobTitle: "Founder",
          image: absoluteUrl("/team/richa-sinha.jpg"),
          worksFor: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
          description: "Founder of PlanToRelocate and Miro Fertility. Has lived in several countries and has more than a decade building consumer and healthtech products.",
        }}
      />
      <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[240px_1fr] md:gap-12">
        <div className="flex flex-col items-center text-center md:items-start md:text-left">
          <div className="relative h-48 w-48 overflow-hidden rounded-3xl bg-slate-100 shadow-lg ring-4 ring-white sm:h-56 sm:w-56 md:h-60 md:w-60">
            <Image src="/team/richa-sinha.jpg" alt="Richa Sinha, founder of PlanToRelocate" fill sizes="240px" className="object-cover" />
          </div>
          <p className="mt-5 font-display text-xl font-bold text-navy-900">Richa Sinha</p>
          <p className="text-sm font-semibold text-orange-700">Founder, PlanToRelocate</p>
          <ul className="mt-5 w-full space-y-3 text-left">
            {FACTS.map((f) => (
              <li key={f.text} className="flex gap-2.5 text-[0.85rem] leading-snug text-slate-600">
                <f.icon className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden /> {f.text}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p id="founder" className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">From the founder</p>
          <h2 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-navy-900 sm:text-4xl">Why I built PlanToRelocate</h2>
          <div className="mt-5 space-y-4 font-serif text-[1.08rem] leading-relaxed text-slate-700">
            <p>
              I&apos;ve lived in several countries, and every move taught me the same lesson: the hard part isn&apos;t the flight. It&apos;s the hundred small things nobody tells you. The paperwork that has to happen in a certain order. The deposit you didn&apos;t budget for. The first weeks, when even opening a bank account feels impossible because you don&apos;t yet have an address, a credit history or a local phone number.
            </p>
            <p>
              The information was usually out there somewhere, but scattered across government websites, forum threads that were years out of date, and sales pages from companies that wanted my business. Every time, I ended up building my own spreadsheet of deadlines and costs, hoping I hadn&apos;t missed the one thing that mattered.
            </p>
            <p>
              I&apos;ve spent more than ten years building consumer and health products, most recently Miro Fertility. The same problem shows up everywhere: people are asked to make life-changing decisions without the information they need to make them well. Moving abroad is one of the biggest of those decisions, and it deserved better than a pile of browser tabs.
            </p>
            <p>So I built the guide I wished I&apos;d had.</p>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200/70 bg-white/60 p-6 sm:p-10">
        <h3 className="text-xl font-bold text-navy-900 sm:text-2xl">How I thought about it</h3>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {PRINCIPLES.map((p, i) => (
            <li key={p.title} className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">{i + 1}</span>
              <p className="mt-3 font-semibold leading-snug text-navy-900">{p.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p.text}</p>
            </li>
          ))}
        </ol>

        <h3 className="mt-10 text-xl font-bold text-navy-900 sm:text-2xl">What makes PlanToRelocate different</h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DIFFERENT.map((d) => (
            <div key={d.title} className="rounded-2xl bg-navy-900 p-5 text-white">
              <d.icon className="h-6 w-6 text-orange-400" aria-hidden />
              <p className="mt-3 font-semibold">{d.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{d.text}</p>
            </div>
          ))}
        </div>

        <figure className="relative mx-auto mt-10 max-w-3xl rounded-2xl border-l-4 border-orange-500 bg-white px-6 py-5 shadow-sm">
          <Quote className="absolute -top-3 left-5 h-6 w-6 rounded-full bg-orange-500 p-1 text-white" aria-hidden />
          <blockquote className="font-display text-lg font-semibold leading-snug text-navy-900 sm:text-xl">
            A good move shouldn&apos;t depend on knowing the right person to ask. It should depend on clear, honest, checked information, and that&apos;s what we publish.
          </blockquote>
          <figcaption className="mt-3 font-serif text-xl italic text-navy-900">Richa</figcaption>
        </figure>
        <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-slate-600">
          We don&apos;t give individual immigration, tax or legal advice. If you spot something that&apos;s wrong or out of date, <Link href="/contact/?topic=Correction#contact-form" className="font-semibold text-orange-700 underline underline-offset-2">tell us</Link> and we&apos;ll fix it.
        </p>
      </div>
    </section>
  );
}
