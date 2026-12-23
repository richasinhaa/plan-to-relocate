import { CLUSTERS, getCluster, getTopic, publishedRefs, refOf, type Phase } from "@/lib/clusters";
import { stageHelp, type HelpLink } from "@/lib/journey-help";
import { prisma } from "@/lib/db";
import { PILLARS, pillarBySlug } from "@/lib/site";

export const ORIGINS = [
  { value: "us", label: "The United States" },
  { value: "uk", label: "The United Kingdom" },
  { value: "india", label: "India" },
  { value: "other", label: "Somewhere else" },
] as const;

export type PlanInput = { to: string; from: string; kids: boolean; work: boolean; when: string };

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Reads a plan from the page's query string; anything unknown falls back to a safe default. */
export function parsePlan(q: Record<string, string | string[] | undefined>): PlanInput | null {
  const get = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : "");
  const to = get("to");
  if (!to) return null;
  const dest = CLUSTERS.find((c) => c.slug === to && c.kind === "destination");
  return {
    to: dest ? dest.slug : "undecided",
    from: ORIGINS.some((o) => o.value === get("from")) ? get("from") : "other",
    kids: get("kids") === "1",
    work: get("work") === "1",
    when: MONTH.test(get("when")) ? get("when") : "",
  };
}

export const planQuery = (p: PlanInput) =>
  new URLSearchParams({ to: p.to, from: p.from, ...(p.kids ? { kids: "1" } : {}), ...(p.work ? { work: "1" } : {}), ...(p.when ? { when: p.when } : {}) }).toString();

/** Guides written for people leaving one particular country, by slug. A plan keeps only those for the visitor's own origin. */
const ORIGIN_SPECIFIC: Record<string, RegExp> = {
  uk: /(^|\/)moving-uk-to-|-from-uk(-|\/|$)|\/uk-statutory-residence-test$|\/keep-home-bank-account-abroad$/,
  us: /(^|\/)moving-us-to-|-from-usa(-|$)|\/moving-abroad-from-usa-checklist$|americans|\/keep-us-|\/us-taxes-americans-abroad$/,
  india: /india|indian/,
};
const fitsOrigin = (ref: string, from: string) => Object.entries(ORIGIN_SPECIFIC).every(([o, re]) => o === from || !re.test(ref));

/** A source of a plan: a journey or a topic series, reduced to steps with guides, timing and help. */
type Source = { slug: string; name: string; href: string; countries?: string[]; stages: { name: string; when: Phase; refs: string[]; help?: string[] }[] };

const fromJourney = (slug: string, steps?: string[]): Source | null => {
  const c = getCluster(slug);
  if (!c) return null;
  return {
    slug: c.slug,
    name: `${c.name} journey`,
    href: `/guides/${c.slug}/`,
    countries: c.countries,
    stages: c.stages.filter((s) => !steps || steps.includes(s.name)).map((s) => ({ name: s.name, when: s.when, refs: [...s.articles, ...(s.general ?? [])], help: s.help })),
  };
};
const fromTopic = (pillar: string, groups: string[]): Source | null => {
  const t = getTopic(pillar);
  const info = pillarBySlug(pillar);
  if (!t || !info) return null;
  return { slug: pillar, name: `${info.short} series`, href: `/${pillar}/`, stages: t.groups.filter((g) => groups.includes(g.name)).map((g) => ({ name: g.name, when: g.when, refs: g.articles })) };
};

/** Which journeys and topic series make up a plan, in reading order. */
function sources(p: PlanInput): Source[] {
  const list: (Source | null)[] = [];
  if (p.to === "undecided") list.push(fromJourney("choosing-where-to-move"), fromTopic("cost-of-living", ["Comparing costs between countries"]));
  else list.push(fromJourney(p.to));
  if (p.work) list.push(fromTopic("career", ["Getting hired abroad", "Offers, packages and contracts", "Working remotely"]));
  if (p.kids) list.push(fromTopic("education", ["Planning with children", "Schools by country"]));
  if (p.from === "us" && p.to !== "moving-to-the-usa") list.push(fromJourney("americans-moving-abroad", ["What follows you", "Keeping your US life running", "Tax, retirement and residency status"]));
  if (p.from === "uk" && p.to !== "moving-to-the-uk") list.push(fromJourney("moving-abroad-from-the-uk", ["Before you leave"]));
  // Someone still deciding gets the general guides for every stage too.
  if (p.to === "undecided") {
    const any = CLUSTERS.find((c) => c.kind === "destination");
    if (any) list.push({ slug: "anywhere", name: "Country journeys", href: "/guides/", stages: any.stages.map((s) => ({ name: s.name, when: s.when, refs: s.general ?? [], help: s.help })) });
  }
  return list.filter((x): x is Source => Boolean(x));
}

export type PlanPhase = { key: Phase; title: string; when: string; items: { href: string; title: string; journey: string }[]; help: HelpLink[] };

const PHASES: { key: Phase; title: string }[] = [
  { key: "decide", title: "Decide" },
  { key: "before", title: "Before you go" },
  { key: "arrive", title: "Your first weeks" },
  { key: "settle", title: "Settling in" },
];

function phaseDates(when: string): Record<Phase, string> {
  if (!when) return { decide: "Start here", before: "In the months before you leave", arrive: "The month you arrive", settle: "Your first months" };
  const [y, m] = when.split("-").map(Number);
  const fmt = (d: Date) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(d);
  const move = new Date(Date.UTC(y, m - 1, 1));
  return { decide: "Now", before: `Now until ${fmt(move)}`, arrive: fmt(move), settle: `From ${fmt(new Date(Date.UTC(y, m, 1)))}` };
}

/** Builds a plan from the journeys and topic series that fit, using published guides only; each guide appears once. */
export async function buildPlan(p: PlanInput): Promise<{ phases: PlanPhase[]; total: number; journeys: { href: string; name: string }[] }> {
  const live = await publishedRefs();
  const picked = sources(p);
  // Guides that belong to another country's journey (a Canada job guide in the Jobs series, say) are left out of a
  // plan for somewhere else. Someone still deciding sees them all.
  const own = new Set(CLUSTERS.find((c) => c.slug === p.to)?.stages.flatMap((s) => s.articles) ?? []);
  const elsewhere = new Set(CLUSTERS.filter((c) => c.kind === "destination" && c.slug !== p.to).flatMap((c) => c.stages.flatMap((s) => s.articles)));
  const fitsDestination = (r: string) => p.to === "undecided" || own.has(r) || !elsewhere.has(r);
  const fits = (r: string) => live.has(r) && fitsOrigin(r, p.from) && fitsDestination(r);
  const refs = [...new Set(picked.flatMap((src) => src.stages.flatMap((s) => s.refs.filter(fits))))];
  const rows = refs.length
    ? await prisma.article.findMany({
        where: { status: "PUBLISHED", OR: refs.map((r) => ({ pillar: PILLARS.find((x) => x.slug === r.split("/")[0])!.pillar, slug: r.split("/")[1] })) },
        select: { slug: true, pillar: true, title: true },
      })
    : [];
  const title = new Map(rows.map((r) => [refOf(r), r.title]));
  const dates = phaseDates(p.when);
  const seen = new Set<string>();
  const phases: PlanPhase[] = [];
  for (const ph of PHASES) {
    const items: PlanPhase["items"] = [];
    const helps: HelpLink[] = [];
    for (const src of picked)
      for (const s of src.stages.filter((x) => x.when === ph.key)) {
        let added = false;
        for (const r of s.refs)
          if (title.has(r) && fits(r) && !seen.has(r)) {
            seen.add(r);
            added = true;
            items.push({ href: `/${r}/`, title: title.get(r)!, journey: src.name });
          }
        if (added) for (const h of await stageHelp({ countries: src.countries }, s.help)) if (!helps.some((x) => x.href === h.href)) helps.push(h);
      }
    if (items.length) phases.push({ ...ph, when: dates[ph.key], items, help: helps.slice(0, 5) });
  }
  const used = picked.filter((src) => phases.some((ph) => ph.items.some((i) => i.journey === src.name))).map((src) => ({ href: src.href, name: src.name }));
  return { phases, total: seen.size, journeys: used };
}
