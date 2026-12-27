import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/site";
import { VISA_COUNTRIES } from "@/lib/tools/visa-finder";
import { RENT_PLACE } from "@/lib/journey-help";

/**
 * A short series of follow-up emails after the quiz or visa finder report: three emails, each one practical next step
 * for the country they're looking at. They ride on the journey course scheduler (CourseEnrollment), keyed
 * "fu:quiz:<slug,slug,slug>" or "fu:visa:<slug>", so unsubscribing stops them like any course.
 */

export type FollowKind = "quiz" | "visa";
type Link = { title: string; url: string };
export type FollowStep = { subject: string; intro: string; heading: string; links: Link[]; button: Link; outro: string };

const DAY = 86_400_000;
/** Days to wait before each email: the first two days after the report, then three, then five. */
export const FOLLOW_DELAYS = [2, 3, 5];

const THE = new Set(["united-states", "united-kingdom", "united-arab-emirates", "netherlands"]);
const name = (slug: string) => VISA_COUNTRIES[slug]?.name ?? slug;
const the = (slug: string) => (THE.has(slug) ? `the ${name(slug)}` : name(slug));
const tool = (slug: string, q?: string) => `/tools/${slug}/${q ? `?${q}` : ""}`;
const rent = (slug: string) => tool("rent-affordability-calculator", RENT_PLACE[slug] ? `place=${RENT_PLACE[slug]}` : undefined);

export const followKey = (kind: FollowKind, countries: string[]) => `fu:${kind}:${countries.filter((c) => VISA_COUNTRIES[c]).slice(0, 3).join(",")}`;

export function parseFollowKey(key: string): { kind: FollowKind; countries: string[] } | null {
  const m = /^fu:(quiz|visa):([a-z,-]+)$/.exec(key);
  if (!m) return null;
  const countries = m[2].split(",").filter((c) => VISA_COUNTRIES[c]);
  return countries.length ? { kind: m[1] as FollowKind, countries } : null;
}

/** The emails of one follow-up series. */
export function followSteps(kind: FollowKind, countries: string[]): FollowStep[] {
  const top = countries[0];
  const journey = VISA_COUNTRIES[top]?.journey ?? "choosing-where-to-move";
  const plan: Link = { title: `Build your move plan for ${the(top)}`, url: `/my-move-plan/?to=${journey}` };
  const journeyLink: Link = { title: `The ${journey === "moving-to-europe" ? "moving to Europe" : `moving to ${the(top)}`} journey, step by step`, url: `/guides/${journey}/` };
  const last: FollowStep = {
    subject: `Your move to ${the(top)}, month by month`,
    intro: `Once you know where and how, the move itself is a long list of tasks with deadlines: notice periods, documents, school places, shipping, the first weeks there. Your move plan puts them in order from your move date, and you can tick them off as you go.`,
    heading: "Plan it out",
    links: [journeyLink, { title: "Printable checklists for each part of the move", url: "/free-checklists/" }],
    button: plan,
    outro: "That's the last of these emails. If you have a question about your move, just reply: a real person reads every one.",
  };

  if (kind === "quiz") {
    const others = countries.slice(1, 3);
    return [
      {
        subject: `${name(top)}: which visa could you get?`,
        intro: `${name(top)} came out top of your shortlist. Before you go further, check the one thing that decides everything else: whether there's a visa route you could realistically get. The visa finder sorts ${the(top)}'s main routes by your work, qualifications, age and citizenship.`,
        heading: others.length ? "Check your other top picks too" : "",
        links: others.map((c) => ({ title: `Work visas for ${the(c)}`, url: tool("work-visa-finder", `country=${c}`) })),
        button: { title: `Check visas for ${the(top)}`, url: tool("work-visa-finder", `country=${top}`) },
        outro: "If no route fits yet, it's worth knowing now: it may change which country goes first on your list.",
      },
      {
        subject: `What a salary in ${name(top)} really leaves you`,
        intro: `Headline salaries don't compare well between countries: tax, social contributions and rent take very different shares. See what a salary leaves you after tax in each of your top picks, then check the rent it supports.`,
        heading: "Run your numbers",
        links: [
          ...countries.slice(1, 3).map((c) => ({ title: `Take-home pay in ${the(c)}`, url: tool("take-home-pay-calculator", `country=${c}`) })),
          { title: `Rent you could afford in ${the(top)}`, url: rent(top) },
          { title: "What the move itself will cost", url: tool("relocation-budget-planner") },
        ],
        button: { title: `Take-home pay in ${the(top)}`, url: tool("take-home-pay-calculator", `country=${top}`) },
        outro: "All the calculators show their assumptions, so you can change anything that doesn't fit your situation.",
      },
      last,
    ];
  }

  return [
    {
      subject: `Getting your documents ready for ${the(top)}`,
      intro: `Most visa delays come from paperwork: a certificate that needs an apostille, a translation, a police check that takes weeks to arrive. Start gathering them now, even before you apply. And if your route needs a job offer, compare offers on what they leave you after tax, not on the headline salary.`,
      heading: "Useful now",
      links: [
        { title: "Documents checklist for moving abroad", url: "/free-checklists/#documents-checklist" },
        { title: "Job offer abroad checklist", url: "/free-checklists/#job-offer-abroad-checklist" },
      ],
      button: { title: `Take-home pay in ${the(top)}`, url: tool("take-home-pay-calculator", `country=${top}`) },
      outro: "Processing times change, so check the official timelines when you're ready to apply.",
    },
    {
      subject: `What moving to ${the(top)} will cost you`,
      intro: `Visa fees are only part of it. The deposit and first month's rent, flights, shipping your things and living costs until the first paycheck usually add up to more. Work out the total now and you'll know how much to save before you go.`,
      heading: "Work out the costs",
      links: [
        { title: `Rent you could afford in ${the(top)}`, url: rent(top) },
        { title: `Shipping your belongings to ${the(top)}`, url: tool("shipping-cost-calculator", `country=${top}`) },
      ],
      button: { title: "Work out your moving budget", url: tool("relocation-budget-planner") },
      outro: "Every calculator shows its assumptions, so you can adjust them to your situation.",
    },
    last,
  ];
}

/** Starts the follow-up series after a quiz or visa report, unless this person already has one for the same countries. */
export async function startFollowUp(email: string, kind: FollowKind, countries: string[]) {
  const key = followKey(kind, countries);
  if (!parseFollowKey(key)) return;
  const exists = await prisma.courseEnrollment.findUnique({ where: { email_journey: { email, journey: key } } });
  if (exists) return;
  // A newer series of the same kind replaces an older one still running, so nobody gets two in parallel.
  await prisma.courseEnrollment.updateMany({ where: { email, journey: { startsWith: `fu:${kind}:` }, active: true }, data: { active: false } });
  await prisma.courseEnrollment.create({ data: { email, journey: key, nextSendAt: new Date(Date.now() + FOLLOW_DELAYS[0] * DAY) } });
}

export const followDelay = (sent: number) => (FOLLOW_DELAYS[sent] ?? 7) * DAY;
export const absolute = (l: Link) => ({ ...l, url: absoluteUrl(l.url) });
