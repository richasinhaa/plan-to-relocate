/** The free printable checklists given in exchange for an email address. PDFs are built by scripts/planner/. */
export type Magnet = {
  slug: string;
  title: string;
  /** Short name for buttons and emails, e.g. "documents checklist". */
  short: string;
  blurb: string;
  pages: number;
  /** Words in a guide's title or tags that make this the best checklist to offer. */
  match: RegExp;
};

export const MAGNETS: Magnet[] = [
  {
    slug: "relocation-planner",
    title: "The Relocation Planner",
    short: "Relocation Planner",
    blurb: "Our 11-page workbook: decision checklist, documents tracker, budget worksheet, timeline from six months out and first-week checklist.",
    pages: 11,
    match: /^$/,
  },
  {
    slug: "documents-checklist",
    title: "Documents Checklist for Moving Abroad",
    short: "documents checklist",
    blurb: "Every document you may need, with a tracker for originals, copies, translations and apostilles for each person.",
    pages: 3,
    match: /\b(visa|visas|document|documents|passport|permit|residency|residence|citizenship|apostille|immigration|paperwork)\b/i,
  },
  {
    slug: "job-offer-abroad-checklist",
    title: "Job Offer Abroad Checklist",
    short: "job offer checklist",
    blurb: "Questions to ask before you accept: take-home pay, living costs, the relocation package, visa support and the contract.",
    pages: 3,
    match: /\b(salary|salaries|job|jobs|offer|work|working|career|employer|tax|taxes|income|pay)\b/i,
  },
  {
    slug: "renting-abroad-checklist",
    title: "Renting Abroad Checklist",
    short: "renting checklist",
    blurb: "Avoid rental scams, check a home properly at the viewing and understand the lease before you sign or pay.",
    pages: 3,
    match: /\b(rent|renting|rental|housing|apartment|apartments|flat|home|homes|neighbourhood|neighborhood|neighbourhoods|neighborhoods|landlord|lease)\b/i,
  },
  {
    slug: "packing-shipping-checklist",
    title: "Packing, Shipping and Selling Checklist",
    short: "packing and shipping checklist",
    blurb: "Decide what to ship, sell, store or carry, compare movers' quotes and pack so nothing goes missing.",
    pages: 3,
    match: /\b(pack|packing|ship|shipping|movers|removal|removals|moving company|container|belongings|furniture)\b/i,
  },
  {
    slug: "moving-with-kids-checklist",
    title: "Moving Abroad with Kids Checklist",
    short: "moving with kids checklist",
    blurb: "Schools, documents, health and the emotional side of moving children abroad, from first talk to first term.",
    pages: 3,
    match: /\b(kids|children|child|family|families|school|schools|schooling|education)\b/i,
  },
  {
    slug: "moving-with-pets-checklist",
    title: "Moving Abroad with Pets Checklist",
    short: "moving with pets checklist",
    blurb: "Microchips, vaccinations, health certificates, travel and arrival for bringing a pet to a new country.",
    pages: 3,
    match: /\b(pet|pets|dog|dogs|cat|cats|animal|animals)\b/i,
  },
  {
    slug: "first-30-days-checklist",
    title: "First 30 Days Abroad Checklist",
    short: "first 30 days checklist",
    blurb: "Registration, bank, health, home and finding your feet in your first day, week and month in a new country.",
    pages: 3,
    match: /\b(arrival|arrive|arriving|first week|first month|settle|settling|bank account|expat life|living in|life in)\b/i,
  },
];

export const PLANNER = MAGNETS[0];
export const magnetBySlug = (slug: string | null | undefined) => MAGNETS.find((m) => m.slug === slug);
export const magnetFile = (m: Magnet) => `/downloads/plantorelocate-${m.slug}.pdf`;
export const magnetCover = (m: Magnet) => `/downloads/covers/${m.slug}.webp`;

/** The most relevant checklist for some text (a guide's title and tags, a city page...). Falls back to the planner. */
export function magnetFor(text: string): Magnet {
  let best = PLANNER;
  let bestHits = 0;
  for (const m of MAGNETS.slice(1)) {
    const hits = (text.match(new RegExp(m.match.source, "gi")) ?? []).length;
    if (hits > bestHits) [best, bestHits] = [m, hits];
  }
  return best;
}
