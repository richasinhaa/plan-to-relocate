import { prisma } from "@/lib/db";
import Link from "next/link";
import Image from "next/image";
import { getSettings } from "@/lib/data";
import { TOOLS } from "@/lib/tools/registry";

export async function SiteFooter() {
  const [settings, nCountries, nCities, nComparisons, nAuthors] = await Promise.all([
    getSettings(),
    prisma.country.count({ where: { status: "PUBLISHED" } }),
    prisma.city.count({ where: { status: "PUBLISHED" } }),
    prisma.comparison.count({ where: { status: "PUBLISHED" } }),
    prisma.author.count(),
  ]);
  // Only link to listings that have something in them (no empty categories).
  const destinations = [
    nCountries > 0 && { label: "All countries", href: "/countries/" },
    nCities > 0 && { label: "All cities", href: "/cities/" },
    nComparisons > 0 ? { label: "Comparisons", href: "/compare/" } : { label: "Compare two cities", href: "/tools/city-comparison/" },
  ].filter(Boolean) as { label: string; href: string }[];
  const year = new Date().getUTCFullYear();
  const cols: { heading: string; links: { label: string; href: string }[] }[] = [
    ...(nCountries + nCities + nComparisons > 0 ? [{ heading: "Destinations", links: destinations }] : []),
    { heading: "Tools", links: [...TOOLS.map((t) => ({ label: t.name, href: `/tools/${t.slug}/` })), { label: "Methodology", href: "/methodology/" }] },
    {
      heading: "Company",
      links: [
        { label: "About us", href: "/about/" },
        { label: "Editorial policy", href: "/editorial-policy/" },
        { label: "Fact-checking policy", href: "/fact-checking-policy/" },
        { label: "Corrections", href: "/corrections/" },
        ...(nAuthors > 0 ? [{ label: "Authors", href: "/authors/" }] : []),
        { label: "Contact", href: "/contact/" },
      ],
    },
  ];
  return (
    <footer className="mt-20 bg-navy-900 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Image src="/brand/plantorelocate-wordmark-compact-reversed.svg" alt="PlanToRelocate" width={180} height={25} className="h-6 w-auto" />
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              {settings.siteTagline} Sourced, dated information to help you decide where to live, work and build your future.
            </p>
            <a href={`mailto:${settings.contactEmail}`} className="mt-3 inline-block text-sm text-white underline underline-offset-4">
              {settings.contactEmail}
            </a>
          </div>
          {cols.map((c) => (
            <div key={c.heading}>
              <div className="text-sm font-semibold text-white">{c.heading}</div>
              <ul className="mt-3 space-y-2 text-sm">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <div>
            © {year} PlanToRelocate ·{" "}
            <Link href="/privacy-policy/" className="hover:text-white">Privacy</Link> ·{" "}
            <Link href="/cookie-policy/" className="hover:text-white">Cookies</Link> ·{" "}
            <Link href="/terms/" className="hover:text-white">Terms</Link> ·{" "}
            <Link href="/disclaimer/" className="hover:text-white">Disclaimer</Link>
          </div>
          <div>General information only. Not financial, tax, legal or immigration advice.</div>
        </div>
      </div>
    </footer>
  );
}
