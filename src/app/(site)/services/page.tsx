import Link from "next/link";
import { LeadCta } from "@/components/lead-cta";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, Building2, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { prisma } from "@/lib/db";
import { SERVICE_COUNTRIES, liveServiceCountries } from "@/lib/services";

export const metadata = pageMetadata({
  title: "Find relocation services by country: movers, insurance, visa help",
  description: "Relocation services for the USA, Canada, UK, Germany, UAE, Singapore and Australia, with how to check each provider on official registers.",
  path: "/services/",
});

export default async function ServicesHub() {
  const [live, rows] = await Promise.all([
    liveServiceCountries(),
    prisma.serviceProvider.findMany({ where: { published: true }, select: { countries: true } }),
  ]);
  if (live.length === 0) notFound();
  const count = (iso: string) => rows.filter((r) => r.countries.includes(iso) || r.countries.includes("GLOBAL")).length;
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Find relocation services", path: "/services/" }]} />
      <PageHeader
        title="Find relocation services"
        intro="Movers, health insurance, money transfer, immigration and tax advice for the country you're moving to, plus how to check any provider on the official register before you pay."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICE_COUNTRIES.map((c) => {
          const on = live.some((l) => l.slug === c.slug);
          const n = count(c.iso);
          const inner = (
            <>
              <div className="font-display text-xl font-semibold text-navy-900">{c.name}</div>
              <p className="mt-1 text-sm text-slate-600">
                {on ? (n ? `${n} provider${n === 1 ? "" : "s"} · how to check a provider` : "How to check movers, insurers and advisers") : "Coming soon"}
              </p>
              {on && <ArrowRight className="mt-4 h-5 w-5 text-orange-600" />}
            </>
          );
          return on ? (
            <Link key={c.slug} href={`/services/${c.slug}/`} className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              {inner}
            </Link>
          ) : (
            <div key={c.slug} className="rounded-3xl border border-dashed border-slate-200 bg-white/60 p-6">{inner}</div>
          );
        })}
      </div>

      <LeadCta className="mt-12" />

      <section className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { icon: ShieldCheck, title: "Checked against official registers", text: "Before a provider is listed we look it up where the law requires it to be licensed or registered, and say what we checked and when." },
          { icon: BadgeCheck, title: "Commercial links are labelled", text: "Some listings are affiliate or sponsored. They are always marked, and they never change what our guides say." },
          { icon: Building2, title: "Run a relocation business?", text: "Licensed providers can ask to be listed. We check every application against the official register first." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-3xl border border-slate-200/80 bg-white p-6">
            <Icon className="h-6 w-6 text-orange-600" />
            <div className="mt-3 font-semibold text-navy-900">{title}</div>
            <p className="mt-1.5 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </section>
      <p className="mt-8 text-sm text-slate-600">
        Want your company listed? <Link href="/contact/?topic=Listing%20request" className="font-semibold text-navy-900 underline">Send a listing request</Link>. Read{" "}
        <Link href="/how-we-make-money/" className="underline">how we make money</Link>.
      </p>
    </Container>
  );
}
