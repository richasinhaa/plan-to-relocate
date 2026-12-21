import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Source } from "@prisma/client";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, Disclaimer, PageHeader } from "@/components/ui";
import { Prose } from "@/components/prose";
import { SourcesList } from "@/components/article/parts";
import { CommercialDisclosure, ProviderCard } from "@/components/services";
import { pageMetadata } from "@/lib/seo";
import { MoveHelpForm } from "@/components/leads";
import { leadDestinations } from "@/lib/leads";
import { SERVICE_CATEGORIES, providersFor, serviceCountry, serviceGuidance } from "@/lib/services";

type Props = { params: Promise<{ country: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = serviceCountry((await params).country);
  if (!c) return {};
  const g = serviceGuidance(c.slug);
  const providers = await providersFor(c.iso);
  return pageMetadata({
    title: g?.metaTitle ?? `Relocation services in ${c.inName}`,
    description: g?.metaDescription ?? `Relocation services for people moving to ${c.inName}.`,
    path: `/services/${c.slug}/`,
    noindex: !g && providers.length === 0,
  });
}

export default async function ServicesCountry({ params }: Props) {
  const c = serviceCountry((await params).country);
  if (!c) notFound();
  const g = serviceGuidance(c.slug);
  const providers = await providersFor(c.iso);
  if (!g && providers.length === 0) notFound();
  const destinations = await leadDestinations();
  const commercial = providers.some((p) => p.affiliateUrl || p.sponsored);
  const cats = SERVICE_CATEGORIES.filter((cat) => providers.some((p) => p.category === cat.key) || g?.checks.some((k) => k.category === cat.key));
  const sources = (g?.sources ?? []).map((s, i) => ({ ...s, id: String(i), accessedOn: new Date(s.accessedOn) })) as unknown as Source[];

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Find relocation services", path: "/services/" }, { name: c.name, path: `/services/${c.slug}/` }]} />
      <PageHeader title={`Relocation services in ${c.inName}`} meta={g?.factCheck ? <>Checked against official sources on {new Date(g.factCheck.checkedOn).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}</> : null} />
      <div className="max-w-3xl">
        {g && <Prose markdown={g.intro} />}
        {commercial && <CommercialDisclosure className="mt-6" />}
        <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2">
          <a href="#get-help" className="rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600">Get help with your move</a>
          {cats.map((cat) => (
            <a key={cat.key} href={`#${cat.key.toLowerCase()}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-navy-700/40">
              {cat.label}
            </a>
          ))}
        </nav>
      </div>

      {cats.map((cat) => {
        const list = providers.filter((p) => p.category === cat.key);
        const check = g?.checks.find((k) => k.category === cat.key);
        return (
          <section key={cat.key} id={cat.key.toLowerCase()} className="mt-12 scroll-mt-24">
            <h2 className="text-2xl font-bold">{check?.heading ?? cat.label}</h2>
            {check && <Prose markdown={check.body} className="mt-3 max-w-3xl" />}
            {list.length > 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((p) => <ProviderCard key={p.id} p={p} />)}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-white/60 px-4 py-3 text-sm text-slate-600">
                No {cat.label.toLowerCase()} listed for {c.inName} yet. Use the checks above on any provider you are considering.
              </p>
            )}
          </section>
        );
      })}

      <section id="get-help" className="mt-16 max-w-3xl scroll-mt-24">
        <h2 className="text-2xl font-bold">Want help finding checked providers in {c.inName}?</h2>
        <p className="mt-2 text-slate-600">Tell us what you need. We reply by email, and only pass your request to providers if you tick the box.</p>
        <div className="mt-5"><MoveHelpForm destinations={destinations} to={c.slug} compact /></div>
      </section>

      <div className="max-w-3xl">
        <SourcesList sources={sources} />
        <p className="mt-8 text-sm text-slate-600">
          Run a licensed relocation business in {c.inName}? <Link href="/contact/?topic=Listing%20request" className="font-semibold text-navy-900 underline">Ask to be listed</Link>.
        </p>
        <Disclaimer>
          Listings are not endorsements, and we don&apos;t compare prices. Always check a provider yourself on the official register before you pay. General information only, not legal, tax or financial advice.
        </Disclaimer>
      </div>
    </Container>
  );
}
