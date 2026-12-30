import { LogoReversed } from "./logo";
import { liveServiceCountries } from "@/lib/services";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { UpdatesForm } from "@/components/leads";
import { ArrowRight } from "lucide-react";
import { TOOLS } from "@/lib/tools/registry";
import { liveClusters } from "@/lib/clusters";

export async function SiteFooter() {
  const [nCountries, nCities, nComparisons, nAuthors, nNews] = await Promise.all([
    prisma.country.count({ where: { status: "PUBLISHED" } }),
    prisma.city.count({ where: { status: "PUBLISHED" } }),
    prisma.comparison.count({ where: { status: "PUBLISHED" } }),
    prisma.author.count(),
    prisma.article.count({ where: { isNews: true, status: "PUBLISHED" } }),
  ]);
  // Only link to listings that have something in them (no empty categories).
  const destinations = [
    nCountries > 0 && { label: "All countries", href: "/countries/" },
    nCities > 0 && { label: "All cities", href: "/cities/" },
    nComparisons > 0 ? { label: "Comparisons", href: "/compare/" } : { label: "Compare two cities", href: "/tools/city-comparison/" },
  ].filter(Boolean) as { label: string; href: string }[];
  const services = await liveServiceCountries();
  if (services.length) destinations.push({ label: "Find relocation services", href: "/services/" });
  const year = new Date().getUTCFullYear();
  const journeys = await liveClusters();
  const cols: { heading: string; links: { label: string; href: string }[] }[] = [
    ...(journeys.length
      ? [{ heading: "Journeys", links: [...journeys.filter((j) => j.kind === "destination").map((j) => ({ label: j.name, href: `/guides/${j.slug}/` })), { label: "All journeys", href: "/guides/" }, { label: "Visual stories", href: "/stories/" }, ...(nNews ? [{ label: "Latest news", href: "/news/" }] : [])] }]
      : []),
    ...(destinations.length > 0 ? [{ heading: "Destinations", links: destinations }] : []),
    { heading: "Tools", links: [...TOOLS.map((t) => ({ label: t.name, href: `/tools/${t.slug}/` })), { label: "Printable relocation planner (PDF)", href: "/relocation-planner/" }, { label: "Moving checklists", href: "/free-checklists/" }, { label: "Get help with your move", href: "/get-relocation-help/" }, { label: "Methodology", href: "/methodology/" }] },
    {
      heading: "Company",
      links: [
        { label: "About us", href: "/about/" },
        { label: "Editorial policy", href: "/editorial-policy/" },
        { label: "Fact-checking policy", href: "/fact-checking-policy/" },
        { label: "Corrections", href: "/corrections/" },
        { label: "How we make money", href: "/how-we-make-money/" },
        { label: "List your company", href: "/services/list-your-company/" },
        ...(nAuthors > 0 ? [{ label: "Authors", href: "/authors/" }] : []),
        { label: "Contact", href: "/contact/" },
      ],
    },
  ];
  return (
    <footer data-print-hide className="relative isolate mt-16 overflow-hidden sm:mt-24 bg-navy-950 text-slate-300">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute -top-72 left-1/2 h-[40rem] w-[64rem] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(234_88_12/0.15),transparent)]" />
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-16">
        <div className="mb-8 flex flex-col items-start justify-between gap-5 border-b border-white/10 pb-8 sm:mb-14 sm:gap-6 sm:pb-12 md:flex-row md:items-end">
          <p className="font-display max-w-xl text-3xl font-semibold leading-tight text-white sm:text-4xl">
            Your world. <span className="text-gradient">Your next move.</span>
          </p>
          <Link
            href={journeys.length ? "/guides/" : "/tools/salary-living-expense-calculator/"}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-navy-900 transition hover:bg-slate-100"
          >
            {journeys.length ? "Find your journey" : "Start planning"} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-10 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-1">
            <LogoReversed />
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Step-by-step journeys for moving abroad, with sourced, dated information at every step.
            </p>
            <Link href="/contact/" className="mt-4 inline-flex rounded-full border border-white/15 px-4 py-2 text-sm text-white transition hover:bg-white/5">
              Contact us
            </Link>
            <div className="mt-8">
              <UpdatesForm dark stack label="Relocation Planner (PDF) + new guides by email" />
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.heading}>
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{c.heading}</div>
              <ul className="mt-4 space-y-2.5 text-sm">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="transition hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t sm:mt-10 border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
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
