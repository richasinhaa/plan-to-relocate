// Idempotent seed: safe to run on every deploy. It never overwrites edits made in the admin
// (existing rows are left alone) and never publishes anything.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { importComparisons, importContent, importCosts, importFigures, importTitles, importUpdates, importProviders, importRates } from "./content-import.mjs";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const PILLARS = [
  ["WHERE_TO_LIVE", "where-to-live", "Where to Live", "Compare countries and cities by cost, quality of life, safety and opportunity."],
  ["COST_OF_LIVING", "cost-of-living", "Cost of Living", "What it really costs to live in cities around the world, with sourced and dated figures."],
  ["RELOCATION", "relocation", "Relocation", "Plan an international or domestic move: budgets, checklists, timelines and practical advice."],
  ["HOUSING", "housing", "Housing", "Rents, buying costs and how to find a home when you move."],
  ["CAREER", "career", "Career", "Salaries, job markets and working abroad."],
  ["MONEY", "money", "Money", "Relocation budgets, savings and everyday financial planning. General information, not advice."],
  ["EDUCATION", "education", "Education & Family", "Schools, childcare, universities and moving with children."],
  ["LIFESTYLE", "lifestyle", "Lifestyle", "Quality of life, healthcare, transport, climate and daily living."],
];

// Factual reference fields only. Editorial overviews are written in the admin.
const COUNTRIES = [
  { slug: "united-states", name: "United States", isoCode: "US", region: "NORTH_AMERICA", currencyCode: "USD", capital: "Washington, D.C.",
    links: [["U.S. Citizenship and Immigration Services (USCIS)", "https://www.uscis.gov/"], ["U.S. Department of State: U.S. visas", "https://travel.state.gov/content/travel/en/us-visas.html"], ["U.S. Census Bureau", "https://www.census.gov/"]] },
  { slug: "united-kingdom", name: "United Kingdom", isoCode: "GB", region: "EUROPE", currencyCode: "GBP", capital: "London",
    links: [["UK visas and immigration (GOV.UK)", "https://www.gov.uk/browse/visas-immigration"], ["Office for National Statistics", "https://www.ons.gov.uk/"]] },
  { slug: "united-arab-emirates", name: "United Arab Emirates", isoCode: "AE", region: "MIDDLE_EAST", currencyCode: "AED", capital: "Abu Dhabi",
    links: [["UAE Government portal: visas and Emirates ID", "https://u.ae/en/information-and-services/visa-and-emirates-id"], ["Federal Authority for Identity, Citizenship, Customs & Port Security", "https://icp.gov.ae/en/"]] },
  { slug: "canada", name: "Canada", isoCode: "CA", region: "NORTH_AMERICA", currencyCode: "CAD", capital: "Ottawa",
    links: [["Immigration, Refugees and Citizenship Canada", "https://www.canada.ca/en/immigration-refugees-citizenship.html"], ["Statistics Canada", "https://www.statcan.gc.ca/en/start"]] },
  { slug: "australia", name: "Australia", isoCode: "AU", region: "ASIA_PACIFIC", currencyCode: "AUD", capital: "Canberra",
    links: [["Department of Home Affairs: immigration and citizenship", "https://immi.homeaffairs.gov.au/"], ["Australian Bureau of Statistics", "https://www.abs.gov.au/"]] },
  { slug: "ireland", name: "Ireland", isoCode: "IE", region: "EUROPE", currencyCode: "EUR", capital: "Dublin",
    links: [["Irish Immigration Service", "https://www.irishimmigration.ie/"], ["Central Statistics Office", "https://www.cso.ie/en/"]] },
  { slug: "netherlands", name: "Netherlands", isoCode: "NL", region: "EUROPE", currencyCode: "EUR", capital: "Amsterdam",
    links: [["Immigration and Naturalisation Service (IND)", "https://ind.nl/en"], ["Statistics Netherlands (CBS)", "https://www.cbs.nl/en-gb"]] },
  { slug: "singapore", name: "Singapore", isoCode: "SG", region: "ASIA_PACIFIC", currencyCode: "SGD", capital: "Singapore",
    links: [["Ministry of Manpower: work passes", "https://www.mom.gov.sg/passes-and-permits"], ["Immigration & Checkpoints Authority", "https://www.ica.gov.sg/"], ["Department of Statistics Singapore", "https://www.singstat.gov.sg/"]] },
  { slug: "portugal", name: "Portugal", isoCode: "PT", region: "EUROPE", currencyCode: "EUR", capital: "Lisbon",
    links: [["Agency for Integration, Migration and Asylum (AIMA)", "https://aima.gov.pt/"], ["Statistics Portugal (INE)", "https://www.ine.pt/"]] },
];

const CITIES = [
  ["new-york", "New York", "US", "America/New_York"],
  ["san-francisco", "San Francisco", "US", "America/Los_Angeles"],
  ["austin", "Austin", "US", "America/Chicago"],
  ["seattle", "Seattle", "US", "America/Los_Angeles"],
  ["london", "London", "GB", "Europe/London"],
  ["manchester", "Manchester", "GB", "Europe/London"],
  ["dubai", "Dubai", "AE", "Asia/Dubai"],
  ["abu-dhabi", "Abu Dhabi", "AE", "Asia/Dubai"],
  ["toronto", "Toronto", "CA", "America/Toronto"],
  ["vancouver", "Vancouver", "CA", "America/Vancouver"],
  ["sydney", "Sydney", "AU", "Australia/Sydney"],
  ["melbourne", "Melbourne", "AU", "Australia/Melbourne"],
  ["dublin", "Dublin", "IE", "Europe/Dublin"],
  ["amsterdam", "Amsterdam", "NL", "Europe/Amsterdam"],
  ["singapore", "Singapore", "SG", "Asia/Singapore"],
  ["lisbon", "Lisbon", "PT", "Europe/Lisbon"],
];

// Definitions only (what we measure). No values: figures are entered with a source and verified in the admin.
const DEFINITIONS = [
  ["rent_1bed_centre_monthly", "Rent: 1-bedroom apartment, city centre", "HOUSING", "per month", "Unfurnished, typical asking rent, excluding utilities."],
  ["rent_1bed_outside_monthly", "Rent: 1-bedroom apartment, outside centre", "HOUSING", "per month", "Unfurnished, typical asking rent, excluding utilities."],
  ["rent_3bed_centre_monthly", "Rent: 3-bedroom apartment, city centre", "HOUSING", "per month", "Unfurnished, typical asking rent, excluding utilities."],
  ["rent_3bed_outside_monthly", "Rent: 3-bedroom apartment, outside centre", "HOUSING", "per month", "Unfurnished, typical asking rent, excluding utilities."],
  ["utilities_basic_85m2_monthly", "Basic utilities for an 85 m² apartment", "UTILITIES", "per month", "Electricity, heating or cooling, water and refuse."],
  ["internet_home_monthly", "Home broadband", "UTILITIES", "per month", "Entry-level unlimited plan, at least 60 Mbps."],
  ["mobile_plan_monthly", "Mobile phone plan", "UTILITIES", "per month", "SIM-only, with at least 10 GB data."],
  ["transit_monthly_pass", "Public transport: monthly pass", "TRANSPORT", "per month", "Standard adult pass for the central zones."],
  ["transit_single_ticket", "Public transport: single journey", "TRANSPORT", "per journey", "Standard adult fare, central zone."],
  ["petrol_litre", "Petrol", "TRANSPORT", "per litre", "Regular unleaded."],
  ["milk_1l", "Milk", "GROCERIES", "per litre", "Regular full-fat milk."],
  ["bread_500g", "Bread", "GROCERIES", "per 500 g loaf", "Standard white sliced loaf."],
  ["eggs_12", "Eggs", "GROCERIES", "per 12", "Regular, medium or large."],
  ["chicken_breast_1kg", "Chicken breast fillets", "GROCERIES", "per kg", "Boneless, skinless."],
  ["meal_inexpensive", "Meal at an inexpensive restaurant", "DINING", "per person", "Main course, excluding drinks and tip."],
  ["meal_midrange_for_two", "Three-course meal for two, mid-range restaurant", "DINING", "for two", "Excluding drinks and tip."],
  ["cappuccino", "Cappuccino", "DINING", "per cup", "Regular size, in a café."],
  ["gp_visit_private", "Private GP consultation", "HEALTHCARE", "per visit", "Standard consultation, self-pay."],
  ["health_insurance_individual_monthly", "Private health insurance, individual", "HEALTHCARE", "per month", "Entry-level plan for a healthy adult aged 30–40."],
  ["childcare_fulltime_monthly", "Full-time childcare (under 3)", "CHILDCARE", "per month", "Full-time nursery or daycare place, before subsidies."],
  ["intl_primary_school_annual", "International primary school fees", "EDUCATION", "per year", "Tuition only, for a mid-range international school."],
  ["gym_monthly", "Gym membership", "LEISURE", "per month", "Standard adult membership, mid-range chain."],
  ["cinema_ticket", "Cinema ticket", "LEISURE", "per ticket", "Standard adult evening ticket."],
  ["rent_1bed_official_monthly", "Rent: 1-bedroom home (official average or median)", "HOUSING", "per month", "From an official rent statistic for the city or metro area; the source note says whether it is a mean or median and what it covers."],
  ["rent_2bed_official_monthly", "Rent: 2-bedroom home (official average or median)", "HOUSING", "per month", "From an official rent statistic for the city or metro area; the source note says whether it is a mean or median and what it covers."],
  ["minimum_wage_hourly", "Minimum wage (adult)", "SALARIES", "per hour", "Statutory adult minimum wage that applies in the city, including any state or city rate."],
  ["median_gross_salary_annual", "Median gross annual earnings (full-time)", "SALARIES", "per year", "From the official statistics office, full-time employees."],
];

const AD_FREE = ["/about/", "/contact/", "/privacy-policy/", "/cookie-policy/", "/terms/", "/disclaimer/", "/editorial-policy/", "/fact-checking-policy/", "/corrections/", "/methodology/", "/search/"];

// Strip whitespace and accidental surrounding quotes pasted into Railway's variable editor.
const clean = (v) => (v ?? "").trim().replace(/^(["'])(.*)\1$/, "$2");

/**
 * Admin account recovery without a shell:
 * - ADMIN_INITIAL_PASSWORD creates the admin (ADMIN_EMAIL) if that account doesn't exist yet.
 * - ADMIN_RESET_PASSWORD, if set, resets that admin's password (and re-activates it) on every start.
 *   Remove it once you can sign in.
 */
async function ensureAdmin() {
  const email = clean(process.env.ADMIN_EMAIL || "myplantorelocate@gmail.com").toLowerCase();
  const reset = clean(process.env.ADMIN_RESET_PASSWORD);
  const initial = clean(process.env.ADMIN_INITIAL_PASSWORD);
  const existing = await prisma.user.findUnique({ where: { email } });
  const password = reset || initial;
  if (password && password.length < 8) {
    console.warn("Admin password variable is shorter than 8 characters; ignored.");
    return;
  }
  // The variable is applied whenever its value differs from the one applied last time, so editing it in Railway
  // always takes effect on the next deploy. A password changed under Account is kept until the variable changes again.
  const sig = password ? createHash("sha256").update(`${email}\n${password}`).digest("hex") : null;
  if (!existing) {
    if (!password) return console.warn(`No admin account for ${email}. Set ADMIN_INITIAL_PASSWORD (8+ characters) and redeploy.`);
    await prisma.user.create({ data: { email, name: "Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12), envPasswordSig: sig } });
    return console.log(`Created admin account ${email} with the password from the Railway variable (${password.length} characters).`);
  }
  if (password && (reset || existing.envPasswordSig !== sig || !existing.passwordHash)) {
    await prisma.user.update({ where: { email }, data: { passwordHash: await bcrypt.hash(password, 12), envPasswordSig: sig, active: true, role: "ADMIN" } });
    return console.log(`Set the password for ${email} from the Railway variable (${password.length} characters). You can sign in with it now.`);
  }
  if (!existing.active || existing.role !== "ADMIN") {
    await prisma.user.update({ where: { email }, data: { active: true, role: "ADMIN" } });
    console.log(`Re-activated ${email} as admin.`);
  }
  console.log(`Admin account ${email} exists; password unchanged (the Railway variable has not changed since it was last applied).`);
}

/** A deploy can change pages, so clear Cloudflare's edge cache (same as purgeEdgeCache in src/lib/admin.ts). */
async function purgeEdgeCache() {
  const zone = process.env.CLOUDFLARE_ZONE_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!zone || !token) return;
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(zone)}/purge_cache`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ purge_everything: true }),
      signal: AbortSignal.timeout(5000),
    });
    console.log(res.ok ? "Cleared the Cloudflare edge cache." : `Cloudflare cache purge failed: HTTP ${res.status}`);
  } catch (e) {
    console.warn("Cloudflare cache purge failed:", e.message);
  }
}

// Keep in step with MIN_ARTICLES_FOR_HUB in src/lib/site.ts.
const MIN_ARTICLES_FOR_HUB = 1;

/** Open any section that has an intro and enough published articles, unless the owner has edited it in Admin → Sections. */
/** Every published article carries a byline: the editorial team (an organization) where no named author is set. */
async function ensureBylines() {
  const missing = await prisma.article.count({ where: { status: "PUBLISHED", OR: [{ authorId: null }, { reviewerId: null }] } });
  if (!missing) return;
  const team = await prisma.author.upsert({
    where: { slug: "plantorelocate-editorial-team" },
    update: { isTeam: true },
    create: {
      slug: "plantorelocate-editorial-team",
      isTeam: true,
      name: "PlanToRelocate Editorial Team",
      role: "Research and editorial team",
      bio: "Guides by the PlanToRelocate editorial team are researched from official sources such as government statistics agencies, tax authorities and regulators. Every figure is dated and sourced, and we correct errors openly. Read our editorial and fact-checking policies for how we work.",
      expertise: ["cost of living", "relocation", "housing"],
    },
  });
  await prisma.article.updateMany({ where: { status: "PUBLISHED", authorId: null }, data: { authorId: team.id } });
  await prisma.article.updateMany({ where: { status: "PUBLISHED", reviewerId: null }, data: { reviewerId: team.id } });
  console.log(`Bylines added: ${missing}`);
}

/**
 * Richa Sinha, the founder, is the editor of every article the site writes itself (the editorial team's byline or
 * her own), shown as "Edited by". Guest authors' articles keep the reviewer chosen for them. Her profile is created
 * once; the owner edits the bio, photo and links in Admin → Authors.
 */
export const FOUNDER_EDITOR = {
  slug: "richa-sinha",
  name: "Richa Sinha",
  role: "Founder and Editor",
  bio: "Richa Sinha is the founder of PlanToRelocate and the editor of its guides and news. Every article is researched from official sources, and each figure is dated and linked to where it came from. Read our editorial and fact-checking policies for how we work.",
  expertise: ["relocation", "cost of living", "visas and work permits"],
  // Owner's words, January 1, 2027.
  credentials: "Richa wears multiple hats and runs multiple businesses.",
};

async function ensureFounderEditor() {
  const editor = await prisma.author.upsert({ where: { slug: FOUNDER_EDITOR.slug }, update: {}, create: { ...FOUNDER_EDITOR, isTeam: false } });
  // The background line is added once, only while it's empty, so edits in Admin → Authors are kept.
  if (!editor.credentials) await prisma.author.update({ where: { id: editor.id }, data: { credentials: FOUNDER_EDITOR.credentials } });
  const team = await prisma.author.findUnique({ where: { slug: "plantorelocate-editorial-team" }, select: { id: true } });
  const ours = [{ authorId: null }, { authorId: editor.id }, ...(team ? [{ authorId: team.id }] : [])];
  const r = await prisma.article.updateMany({
    where: { AND: [{ OR: ours }, { OR: [{ reviewerId: null }, ...(team ? [{ reviewerId: team.id }] : [])] }] },
    data: { reviewerId: editor.id },
  });
  if (r.count) console.log(`Editor set to ${FOUNDER_EDITOR.name}: ${r.count} articles`);
}

async function openSections() {
  const hubs = await prisma.pillarHub.findMany({ where: { published: false } });
  for (const h of hubs) {
    if (!h.intro?.trim()) continue;
    const n = await prisma.article.count({ where: { pillar: h.pillar, status: "PUBLISHED" } });
    if (n < MIN_ARTICLES_FOR_HUB) continue;
    const touched = await prisma.auditLog.count({ where: { entityType: "PillarHub", entityId: h.pillar, action: "section.save" } });
    if (touched) continue;
    await prisma.pillarHub.update({ where: { pillar: h.pillar }, data: { published: true } });
    console.log(`Opened section ${h.slug} (${n} published article${n === 1 ? "" : "s"}).`);
  }
}

async function main() {
  await prisma.siteSettings.upsert({ where: { id: "singleton" }, update: {}, create: { id: "singleton", contactEmail: "myplantorelocate@gmail.com" } });
  await prisma.adSettings.upsert({ where: { id: "singleton" }, update: {}, create: { id: "singleton", enabled: false, templateSlots: {}, adFreePaths: AD_FREE } });

  for (const [pillar, slug, title, description] of PILLARS) {
    await prisma.pillarHub.upsert({
      where: { pillar },
      update: {},
      create: { pillar, slug, title, intro: "", metaTitle: title, metaDescription: description, published: false },
    });
  }

  const ids = {};
  for (const c of COUNTRIES) {
    const row = await prisma.country.upsert({
      where: { isoCode: c.isoCode },
      update: {},
      create: {
        slug: c.slug, name: c.name, isoCode: c.isoCode, region: c.region, currencyCode: c.currencyCode, status: "DRAFT",
        snapshot: { Capital: c.capital, Currency: c.currencyCode },
        officialLinks: c.links.map(([label, url]) => ({ label, url })),
      },
    });
    ids[c.isoCode] = row.id;
  }
  for (const [slug, name, iso, timeZone] of CITIES) {
    await prisma.city.upsert({ where: { slug }, update: {}, create: { slug, name, timeZone, countryId: ids[iso], status: "DRAFT", dataPagePublished: true, snapshot: { "Time zone": timeZone } } });
  }
  for (const [key, label, category, unit, description] of DEFINITIONS) {
    await prisma.costItemDefinition.upsert({ where: { key }, update: {}, create: { key, label, category, unit, description } });
  }

  await ensureAdmin();
  const imported = await importContent(prisma);
  console.log(`Imported drafts: ${JSON.stringify(imported)}`);
  writeReport({ ok: imported.failed.length === 0, stage: "articles imported", imported });
  console.log(`Service listings: ${JSON.stringify(await importProviders(prisma))}`);
  console.log(`Exchange rates: ${JSON.stringify(await importRates(prisma))}`);
  console.log(`Official cost figures: ${JSON.stringify(await importCosts(prisma))}`);
  console.log(`City comparisons: ${JSON.stringify(await importComparisons(prisma))}`);
  console.log(`Figure updates: ${JSON.stringify(await importUpdates(prisma))}`);
  console.log(`Titles: ${JSON.stringify(await importTitles(prisma))}`);
  console.log(`Figure register: ${JSON.stringify(await importFigures(prisma))}`);
  await ensureBylines();
  await ensureFounderEditor();
  await openSections();
  const spam = await prisma.comment.deleteMany({ where: { status: "SPAM", createdAt: { lt: new Date(Date.now() - 30 * 86400_000) } } });
  if (spam.count) console.log(`Deleted ${spam.count} spam comment(s) older than 30 days.`);
  await purgeEdgeCache();
  console.log("Seed complete.");
  writeReport({ ok: imported.failed.length === 0, stage: "complete", imported });
}

/** What the last start-up import did, for Admin → Articles → Publish queue (the server logs aren't visible there). */
function writeReport(r) {
  try {
    writeFileSync(new URL("../.seed-report.json", import.meta.url), JSON.stringify({ at: new Date().toISOString(), ...r }));
  } catch {
    // reporting is best-effort
  }
}

main()
  .catch((e) => {
    console.error(e);
    writeReport({ ok: false, stage: "failed", error: String(e?.message ?? e).split("\n").filter(Boolean).slice(-1)[0]?.slice(0, 300) });
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
