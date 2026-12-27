import { CLUSTERS, getCluster, getTopic, publishedRefs, refOf, type Phase } from "@/lib/clusters";
import { stageHelp, type HelpLink } from "@/lib/journey-help";
import { prisma } from "@/lib/db";
import { PILLARS, pillarBySlug } from "@/lib/site";
import { VISA_COUNTRIES } from "@/lib/tools/visa-finder";
import { COUNTRIES as TAX_COUNTRIES } from "@/lib/tools/take-home";
import { DESTINATIONS as SHIP_DEST } from "@/lib/tools/shipping";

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
  uk: /(^|\/)moving-uk-to-|-from-uk(-|\/|$)|\/uk-statutory-residence-test$|\/keep-home-bank-account-abroad$|\/international-relocation-checklist$|\/pensions-moving-abroad$/,
  us: /(^|\/)moving-us-to-|-from-usa(-|$)|\/moving-abroad-from-usa-checklist$|americans|\/keep-us-|\/us-taxes-americans-abroad$|\/working-remotely-for-us-company|\/401k-|\/hsa-after|\/state-income-tax-after|\/freeze-us-credit|\/us-credit-card-foreign|\/foreign-bank-w9|\/renew-us-drivers|\/us-drivers-license-after|\/us-car-registration|\/register-birth-abroad-us|\/green-card-holder-living-abroad|\/us-citizen-married/,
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

/** Guides only for families with children, left out of a plan without kids. */
const KIDS_ONLY = /^education\/(?!study-)|family-budget|childcare|with-kids|neighbourhood-schools|school/;

type Cond = (p: PlanInput) => boolean;
/**
 * The plan is a list of things to do, each due a set number of months before or after the move. A task links the
 * guides that explain how to do it, drawn from the visitor's journeys; each guide is used once.
 */
type Step = string | { text: string; when: Cond };
type TaskDef = { id: string; phase: Phase; month: number; title: string; detail: string; steps: Step[]; guides?: RegExp; when?: Cond; optional?: string; tool?: HelpLink };
const kids: Cond = (p) => p.kids;
const decided: Cond = (p) => p.to !== "undecided";
const TASKS: TaskDef[] = [
  { id: "shortlist", phase: "decide", month: -12, when: (p) => p.to === "undecided", title: "Shortlist two or three countries", detail: "Compare living costs, the visas you could realistically get and work in your field before settling on one place.", guides: /how-to-choose-a-country|easiest-countries|choosing-a-city|where-can-i-afford|quality-of-life|tax-free-salary|compare-cost-of-living|climate|work-life/, tool: { href: "/tools/where-should-i-move-quiz/", label: "Where should I move? quiz", kind: "tool" }, steps: ["List what matters most to you: work, cost, climate, language, family nearby", "Check that at least one visa route is realistic in each country", "Compare rent and take-home pay in one or two cities per country", "Talk to people who live there: friends, colleagues, online groups"] },
  { id: "visa-route", phase: "decide", month: -12, title: "Find the visa route you qualify for", detail: "Check which routes fit your situation in the work visa finder, then read who qualifies, what it costs and how long it takes. Everything else in your plan depends on this.", guides: /visa|express-entry|skilled-worker|points-test|compass|(^|\/)moving-[a-z-]+-to-|moving-to-[a-z-]+-from|moving-india-to/, tool: { href: "/tools/work-visa-finder/", label: "Work visa finder", kind: "tool" }, steps: ["Go to the destination government's official immigration website, not an agent's site", "Note every route you might qualify for: work, skilled or points-based, study, family", "Write down what each needs: job offer, salary level, qualifications, language test, savings", "Note the fees and the current processing times", "If your case is complicated, speak to a regulated immigration adviser"] },
  { id: "salary", phase: "decide", month: -11, title: "Work out the salary you'll need there", detail: "Work out what a salary there leaves you after tax in the take-home pay calculator, then check it against rent and everyday costs in the city you're aiming for.", guides: /salary-to-live-comfortably|monthly-budget|family-budget|cost-of-living-[a-z]|purchasing-power/, tool: { href: "/tools/take-home-pay-calculator/", label: "Take-home pay calculator", kind: "tool" }, steps: ["Pick the city, and the area you'd probably live in", "Look up typical rent for the home you need", "Work out take-home pay after local income tax and social contributions", "Add transport, groceries, utilities and insurance", { text: "Add childcare and school costs", when: kids }, "Run your numbers in the salary and living-expense calculator"] },
  { id: "job", phase: "decide", month: -10, when: (p) => p.work, title: "Line up a job offer or a remote-work arrangement", detail: "Most work visas need an offer first. If you'll keep working for an employer back home, get their agreement in writing.", guides: /^career\/|compare-job-offers|negotiate|working-remotely|moving-to-[a-z]+-for-a-job/, steps: ["Rewrite your CV in the local format", "Check whether your profession needs your qualifications recognized", "Apply directly and through recruiters who hire from abroad", "Compare offers after tax and living costs, not on headline salary", "Ask for a relocation package: flights, shipping, temporary housing, visa fees", "If you'll work remotely, get your employer's agreement in writing and check tax and payroll"] },
  { id: "scout", phase: "decide", month: -9, when: decided, optional: "If you can", title: "Visit before you commit", detail: "A short trip to see neighborhoods, commutes and prices in person can save an expensive mistake.", guides: /scouting/, steps: ["Visit your shortlisted neighborhoods at different times of day", "Time the commute to work", { text: "Visit the schools you're considering", when: kids }, "Check supermarket prices and rents on local listing sites"] },
  { id: "budget", phase: "before", month: -8, title: "Set your moving budget and start saving", detail: "Add up the move itself, deposits, and living costs until your first paycheck, plus a cushion for surprises.", guides: /cost-to-move|hidden-costs|emergency-fund|save-before|upfront-rent|currency-risk/, tool: { href: "/tools/relocation-budget-planner/", label: "Relocation budget planner", kind: "tool" }, steps: ["Price the move: flights, shipping or extra baggage, and visa fees", "Add the deposit and upfront rent for your first home", "Add temporary housing for your first weeks", "Cover your living costs until the first paycheck arrives", "Keep an emergency fund on top", "Set a monthly savings target to reach the total by your move date"] },
  { id: "documents", phase: "before", month: -7, title: "Gather and check your documents", detail: "Make sure your passport stays valid well beyond your planned visa dates, and find birth, marriage and degree certificates. Ask the immigration authority whether any need an official translation or an apostille.", steps: ["Passports for everyone moving: check the expiry dates", "Birth certificates, and marriage or divorce certificates if they apply", "Degree certificates and transcripts", "Reference letters from employers", "Police certificates, if your visa asks for them", "Medical and vaccination records", { text: "School reports and vaccination records for your children", when: kids }, "Ask whether any need an apostille or a certified translation", "Keep scans of everything in secure cloud storage"] },
  { id: "apply-visa", phase: "before", month: -6, title: "Apply for your visa", detail: "Apply as soon as you're eligible: processing can take weeks or months. Hold off on non-refundable flights and handing in notice until it's approved.", guides: /visa|express-entry|emirates-id/, steps: ["Complete the application on the official website", "Book any biometrics or medical appointments", "Pay the fees and keep the receipts", "Reply quickly to any request for more documents", "Once approved, check the visa's conditions and dates"] },
  { id: "schools", phase: "before", month: -6, when: kids, title: "Choose schools and check application deadlines", detail: "School places and deadlines often decide where you can live, so look at them before you pick a home.", guides: /^education\/(?!study-)|childcare/, steps: ["Decide between local state, international and bilingual schools", "Check admission rules and deadlines for your move date", "Shortlist neighborhoods near the schools you want", "Ask each school which documents it needs", "Arrange childcare for younger children"] },
  { id: "tax", phase: "before", month: -4, title: "Check what leaving means for your tax and pension", detail: "Find out how your home country taxes you once you leave, and what happens to pensions and savings accounts. A tax professional can confirm your own position.", guides: /tax|pension|401k|hsa|residence-test|183-day/, steps: ["Find out when you stop being tax resident at home", "Check whether there's a tax treaty between the two countries", "Decide what to do with pensions and retirement accounts", "Tell your tax office, or file a departure return if one is needed", "If you have investments, property or a business, book a cross-border tax adviser"] },
  { id: "pets", phase: "before", month: -6, optional: "If you're bringing a pet", title: "Start your pet's travel paperwork", detail: "Vaccinations, microchips and blood tests can take months for some countries.", guides: /pets/, steps: ["Read the destination's pet import rules on its official website", "Book the microchip, vaccinations and any blood tests with your vet", "Check the airline's pet rules and book the flight", "Get the health certificate within the required time window"] },
  { id: "movers", phase: "before", month: -3, title: "Get mover quotes and decide what to take", detail: "Compare like-for-like quotes, and decide what to ship, sell or store.", guides: /movers|ship-or-sell|ship-car|furniture/, tool: { href: "/tools/shipping-cost-calculator/", label: "Shipping cost calculator", kind: "tool" }, steps: ["Get at least three quotes from international movers", "Compare them on the same volume, insurance and door-to-door service", "Decide what to ship, sell, give away or store", "Check the destination's customs rules for household goods", "Book your moving date"] },
  { id: "health", phase: "before", month: -2, title: "Arrange health cover for the move", detail: "Find out when the local system will cover you, and insure the gap until then.", guides: /expat-health-insurance|health-insurance-local/, steps: ["Find out when you can join the local health system", "Buy health insurance for any gap", "Get enough prescription medicine for your first months, and a letter from your doctor", "Have medical and dental check-ups before you leave"] },
  { id: "money", phase: "before", month: -2, title: "Set up banking and money transfers", detail: "Keep a home account open, compare transfer fees, and see whether you can open a local account before you arrive.", guides: /bank|sending-money|keep-[a-z-]*phone|credit-card|freeze-us-credit|w9/, steps: ["Tell your home bank you're moving and update your contact details", "Keep one home account open for bills and transfers", "Compare money transfer fees and exchange rates", "Check whether you can open a local account before you arrive", "Get a card that works abroad without high fees"] },
  { id: "home", phase: "before", month: -2, title: "Give notice on your home and cancel contracts", detail: "Check your lease or sale timeline, and plan to stop or transfer utilities, phone plans and subscriptions.", guides: /breaking-lease|relocation-checklist|moving-abroad-from-usa-checklist|moving-to-usa-checklist/, steps: ["Give notice on your rental, or start selling or letting your home", "Cancel or transfer utilities, internet and subscriptions", "Set up mail forwarding", "Decide whether to keep your phone number", "Cancel insurance you won't need"] },
  { id: "housing", phase: "before", month: -1, title: "Book your first weeks' stay and plan the home search", detail: "Short-term housing lets you view places in person. Never pay a deposit for a home you haven't seen or verified.", guides: /renting|scam|furnished|buy-or-rent|hdb/, tool: { href: "/tools/rent-affordability-calculator/", label: "Rent affordability calculator", kind: "tool" }, steps: ["Book short-term accommodation for your first weeks", "Learn how renting works there: deposits, contracts, what landlords ask for", "Get ready what landlords ask for: ID, proof of income, references", "Use trusted listing sites, and never pay for a home you haven't seen or verified"] },
  { id: "register", phase: "arrive", month: 0, title: "Do your first official registrations", detail: "Register your address and get your local ID or tax numbers in the order the country requires.", guides: /first-week|social-security-number|emirates-id|residence-visa/, steps: ["Register your address, where the country requires it", "Get your tax or social security number", "Collect your residence card or permit, if you need one", "Register with your embassy or consulate, if you'd like their updates"] },
  { id: "bank-local", phase: "arrive", month: 0, title: "Open a local bank account and get a local phone number", detail: "Many other steps, from renting to getting paid, need both.", guides: /newcomer-bank|open-us-bank|bank-account/, steps: ["Open a local bank account", "Get a local SIM or phone plan", "Give your bank details to your employer for payroll", "Set up transfers from your home account"] },
  { id: "healthcare", phase: "arrive", month: 0, title: "Sign up for health care", detail: "Register with the public system or your insurer, and find a doctor before you need one.", guides: /register-gp|medicare|healthcare|health-insurance-newcomers/, steps: ["Register with the public health system or activate your insurance", "Find a family doctor and a dentist", "Save the emergency number and find your nearest hospital"] },
  { id: "enrol", phase: "arrive", month: 0, when: kids, title: "Enroll your children in school", detail: "Bring vaccination records and school reports; some schools also ask for proof of address.", steps: ["Hand in school applications and documents", "Buy uniforms and supplies", "Arrange school transport or after-school care"] },
  { id: "licence", phase: "settle", month: 1, title: "Exchange or get your driving license", detail: "Many countries let you drive on a foreign license only for a limited time after you become resident.", guides: /driv|licen|car-registration/, steps: ["Check how long you can drive on your current license", "Exchange your license, or book a local test if you can't exchange it", "Arrange car insurance if you buy or lease a car"] },
  { id: "credit", phase: "settle", month: 2, title: "Start building a local credit history", detail: "A local credit record makes renting, phone contracts and loans easier later.", guides: /credit/, steps: ["Get a local credit card or a secured card, and pay it off in full each month", "Pay rent, phone and utility bills on time", "Check your credit report once you have one"] },
  { id: "people", phase: "settle", month: 2, title: "Meet people and settle into local life", detail: "Language classes, clubs and newcomer groups are the quickest way to build a life outside work.", guides: /friends|culture-shock|language/, steps: ["Join a language class if you need the language", "Join newcomer groups, clubs or volunteering", "Say yes to invitations from colleagues and neighbors"] },
  { id: "review", phase: "settle", month: 3, title: "Review your budget after three months", detail: "Compare what you actually spend with your plan, and adjust.", guides: /first-three-months|budget/, steps: ["Compare what you spent with your budget", "Adjust your spending and savings", "Top your emergency fund back up"] },
];

export type PlanTask = { id: string; title: string; detail: string; steps: string[]; due: string; dueDate?: string; optional?: string; guides: { href: string; title: string }[]; tool?: HelpLink };
export type PlanPhase = { key: Phase; title: string; when: string; tasks: PlanTask[]; help: HelpLink[] };

const PHASES: { key: Phase; title: string }[] = [
  { key: "decide", title: "Decide" },
  { key: "before", title: "Before you go" },
  { key: "arrive", title: "Your first weeks" },
  { key: "settle", title: "Settling in" },
];

const fmtMonth = (d: Date) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(d);

function phaseDates(when: string): Record<Phase, string> {
  if (!when) return { decide: "Start here", before: "In the months before you leave", arrive: "The month you arrive", settle: "Your first months" };
  const [y, m] = when.split("-").map(Number);
  const move = new Date(Date.UTC(y, m - 1, 1));
  return { decide: "Now", before: `Now until ${fmtMonth(move)}`, arrive: fmtMonth(move), settle: `From ${fmtMonth(new Date(Date.UTC(y, m, 1)))}` };
}

/** When a task is due: a month if we know the move date ("as soon as you can" once that month has passed), else relative. */
function due(month: number, when: string): { label: string; date?: string } {
  if (!when) {
    if (month < 0) return { label: `${-month} month${month === -1 ? "" : "s"} before you move` };
    if (month === 0) return { label: "The month you arrive" };
    return { label: `${month} month${month === 1 ? "" : "s"} after you arrive` };
  }
  const [y, m] = when.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + month, 1));
  const now = new Date();
  const thisMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  if (d < thisMonth) return { label: "As soon as you can", date: thisMonth.toISOString().slice(0, 10) };
  return { label: month < 0 ? `By ${fmtMonth(d)}` : fmtMonth(d), date: d.toISOString().slice(0, 10) };
}

/** Builds the plan: dated tasks for this move, each with the guides that explain it; leftover guides are listed after. */
export async function buildPlan(p: PlanInput): Promise<{ phases: PlanPhase[]; total: number; more: { href: string; title: string }[]; journeys: { href: string; name: string }[] }> {
  const live = await publishedRefs();
  const picked = sources(p);
  // Guides that belong to another country's journey (a Canada job guide in the Jobs series, say) are left out of a
  // plan for somewhere else. Someone still deciding sees them all.
  const own = new Set(CLUSTERS.find((c) => c.slug === p.to)?.stages.flatMap((s) => s.articles) ?? []);
  const elsewhere = new Set(CLUSTERS.filter((c) => c.kind === "destination" && c.slug !== p.to).flatMap((c) => c.stages.flatMap((s) => s.articles)));
  const fitsDestination = (r: string) => p.to === "undecided" || own.has(r) || !elsewhere.has(r);
  const fits = (r: string) => live.has(r) && fitsOrigin(r, p.from) && fitsDestination(r) && (p.kids || !KIDS_ONLY.test(r));
  // Reading order: the destination's own guides first, then the series.
  const pool = [...new Set(picked.flatMap((src) => src.stages.flatMap((s) => s.refs.filter(fits))))].sort((a, b) => Number(own.has(b)) - Number(own.has(a)));
  const rows = pool.length
    ? await prisma.article.findMany({
        where: { status: "PUBLISHED", OR: pool.map((r) => ({ pillar: PILLARS.find((x) => x.slug === r.split("/")[0])!.pillar, slug: r.split("/")[1] })) },
        select: { slug: true, pillar: true, title: true },
      })
    : [];
  const title = new Map(rows.map((r) => [refOf(r), r.title]));
  const used = new Set<string>();
  const dates = phaseDates(p.when);

  // Help links (tools, checklists, services) for each phase, from the stages that feed it.
  const helpFor = async (ph: Phase) => {
    const out: HelpLink[] = [];
    for (const src of picked)
      for (const s of src.stages.filter((x) => x.when === ph))
        for (const h of await stageHelp({ countries: src.countries }, s.help)) if (!out.some((x) => x.href === h.href) && (p.kids || !/kids|school/.test(h.href)) && (p.work || !/job/.test(h.href))) out.push(h);
    return out.slice(0, 4);
  };

  // Point the visa finder and rent calculator at the destination country when there is just one.
  const one = CLUSTERS.find((c) => c.slug === p.to)?.countries;
  const country = one?.length === 1 ? one[0] : null;
  const toolFor = (tool?: HelpLink) => {
    if (!tool || !country) return tool;
    if (tool.href === "/tools/work-visa-finder/" && VISA_COUNTRIES[country]) return { ...tool, href: `${tool.href}?country=${country}` };
    if (tool.href === "/tools/shipping-cost-calculator/" && SHIP_DEST.some((d) => d.slug === country)) return { ...tool, href: `${tool.href}?country=${country}` };
    if (tool.href === "/tools/take-home-pay-calculator/" && TAX_COUNTRIES.some((c) => c.slug === country)) return { ...tool, href: `${tool.href}?country=${country}` };
    return tool;
  };

  const phases: PlanPhase[] = [];
  let total = 0;
  for (const ph of PHASES) {
    const tasks: PlanTask[] = [];
    for (const t of TASKS.filter((x) => x.phase === ph.key && (!x.when || x.when(p))).sort((a, b) => a.month - b.month)) {
      // One guide per task: the plan is a to-do list, not a reading list. The rest go in "More guides" below.
      const guides = t.guides ? pool.filter((r) => title.has(r) && !used.has(r) && t.guides!.test(r)).slice(0, 1) : [];
      guides.forEach((r) => used.add(r));
      // A pet or scouting task with nothing to read is still worth listing; an optional one is skipped if nothing backs it.
      if (t.optional && t.guides && !guides.length) continue;
      const d = due(t.month, p.when);
      const steps = t.steps.flatMap((x) => (typeof x === "string" ? [x] : x.when(p) ? [x.text] : []));
      tasks.push({ id: t.id, title: t.title, detail: t.detail, steps, due: d.label, dueDate: d.date, optional: t.optional, tool: toolFor(t.tool), guides: guides.map((r) => ({ href: `/${r}/`, title: title.get(r)! })) });
    }
    total += tasks.length;
    if (tasks.length) phases.push({ ...ph, when: dates[ph.key], tasks, help: await helpFor(ph.key) });
  }
  const more = pool.filter((r) => title.has(r) && !used.has(r)).map((r) => ({ href: `/${r}/`, title: title.get(r)! }));
  const journeys = picked.map((src) => ({ href: src.href, name: src.name }));
  return { phases, total, more, journeys };
}
