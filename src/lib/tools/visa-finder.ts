import data from "@/content/tool-data/visas.json";

export type Route = {
  id: string; name: string; short: string; oneLine: string; offer: boolean; sponsor: boolean; employer: string | null;
  salary: { amount: number | null; currency: string | null; period: string | null; basis: string | null; notes: string | null } | null;
  education: string | null; experience: string | null; occupation: string | null; language: string | null; age: string | null;
  nationality: string | null; cap: string | null; fees: { label: string; amount: number; currency: string }[];
  processing: string | null; duration: string | null; family: string | null; pr: string; prNote: string | null; url: string;
  flags: { needsJobOffer: boolean; forStudentsInCountryOnly: boolean; forSelfEmployed: boolean; forRemoteWorkers: boolean; nationalityLimited: boolean; ageLimit: number | null; minDegree: string | null };
};
export type VisaCountry = { name: string; journey: string; checker: string | null; note?: string; routes: Route[]; sources: { title: string; publisher: string; url: string; accessedOn: string }[] };

export const VISA_COUNTRIES = data.countries as unknown as Record<string, VisaCountry>;
export const VISA_CHECKED_ON = data.checkedOn;

export const SITUATIONS = [
  { value: "offer", label: "I have a job offer", hint: "Or I'm talking to an employer there" },
  { value: "search", label: "I want to move, then find a job", hint: "No offer yet" },
  { value: "transfer", label: "My employer is transferring me", hint: "Same company, office abroad" },
  { value: "remote", label: "I work remotely for a company abroad", hint: "Keep my current job" },
  { value: "self", label: "I'm self-employed or starting a business", hint: "Freelancer or founder" },
  { value: "graduate", label: "I'm studying or just graduated there", hint: "From a university in that country" },
] as const;
export const DEGREES = [
  { value: "none", label: "School only" },
  { value: "vocational", label: "Vocational or trade qualification" },
  { value: "bachelor", label: "Bachelor's degree" },
  { value: "master", label: "Master's or PhD" },
] as const;
export const AGES = [
  { value: "30", label: "30 or under" },
  { value: "35", label: "31 to 35" },
  { value: "45", label: "36 to 44" },
  { value: "99", label: "45 or over" },
] as const;
export const CITIZENSHIPS = [
  { value: "india", label: "India" },
  { value: "us", label: "United States" },
  { value: "canada", label: "Canada" },
  { value: "uk", label: "United Kingdom" },
  { value: "eu", label: "An EU country" },
  { value: "australia", label: "Australia" },
  { value: "nz", label: "New Zealand" },
  { value: "other", label: "Another country" },
] as const;

export type VisaAnswers = { country: string; situation: string; degree: string; age: string; citizen: string };
export type Fit = "best" | "also" | "no";
export type Checked = { route: Route; fit: Fit; why: string[] };

const NAMES: Record<string, string[]> = { india: ["India"], us: ["United States"], canada: ["Canada"], uk: ["United Kingdom", "British"], australia: ["Australia"], nz: ["New Zealand"] };
const EU = ["Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus", "Czech", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Ireland", "Italy", "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands", "Poland", "Portugal", "Romania", "Slovakia", "Slovenia", "Spain", "Sweden"];
const RANK: Record<string, number> = { none: 0, secondary: 0, vocational: 1, bachelor: 2, master: 3 };
const DEGREE_TEXT: Record<string, string> = { vocational: "a vocational qualification", bachelor: "a degree (bachelor's or equivalent)", master: "a master's degree or higher" };

export function cleanVisaAnswers(a: Partial<Record<keyof VisaAnswers, unknown>>): VisaAnswers | null {
  const pick = <T extends readonly { value: string }[]>(list: T, v: unknown) => (typeof v === "string" && list.some((o) => o.value === v) ? v : null);
  const country = typeof a.country === "string" && a.country in VISA_COUNTRIES ? a.country : null;
  const out = { country, situation: pick(SITUATIONS, a.situation), degree: pick(DEGREES, a.degree), age: pick(AGES, a.age), citizen: pick(CITIZENSHIPS, a.citizen) };
  return Object.values(out).every(Boolean) ? (out as VisaAnswers) : null;
}

/** "yes", "no" or "maybe": whether a nationality-limited route is open to this citizen. */
function nationalityFit(r: Route, citizen: string): "yes" | "no" | "maybe" {
  if (!r.flags.nationalityLimited) return "yes";
  const text = r.nationality ?? "";
  if (/EU\/EEA\/Swiss/.test(text)) return citizen === "eu" ? "yes" : "no";
  if (citizen === "eu") return EU.some((c) => text.includes(c)) ? "maybe" : /see the|treaty|among others/.test(text) ? "maybe" : "no";
  if (citizen === "other" || /see the|treaty|among others/.test(text)) return NAMES[citizen]?.some((n) => text.includes(n)) ? "yes" : "maybe";
  return NAMES[citizen]?.some((n) => text.includes(n)) ? "yes" : "no";
}

/** Checks every route in a country against the answers. Order: best fits first, then other options, then the rest with the reason. */
export function checkRoutes(a: VisaAnswers): Checked[] {
  const c = VISA_COUNTRIES[a.country];
  const ageMax = Number(a.age);
  const out = c.routes.map((r): Checked => {
    const f = r.flags;
    const why: string[] = [];
    const nat = nationalityFit(r, a.citizen);
    if (nat === "no") why.push(`Only for citizens of certain countries${a.citizen === "other" ? "" : ", not yours"}`);
    if (f.ageLimit && ageMax > f.ageLimit && !(f.ageLimit === 45 && ageMax === 45)) why.push(`Age limit: ${f.ageLimit === 45 ? "under 45" : `up to ${f.ageLimit}`}`);
    if (f.minDegree && RANK[f.minDegree] > (RANK[a.degree] ?? 0) && DEGREE_TEXT[f.minDegree]) why.push(`Usually needs ${DEGREE_TEXT[f.minDegree]}`);
    if (f.forStudentsInCountryOnly && a.situation !== "graduate") why.push(`For people who studied in ${c.name === "USA" || c.name === "UK" || c.name === "UAE" || c.name === "Netherlands" ? `the ${c.name}` : c.name}`);
    if (why.length) return { route: r, fit: "no", why };

    const eu = /EU\/EEA\/Swiss/.test(r.nationality ?? "");
    const intraCompany = /intra-company|ICT|L-1|transfer|Senior or Specialist/i.test(`${r.short} ${r.name}`);
    const general = !f.needsJobOffer && !f.forSelfEmployed && !f.forRemoteWorkers && !f.forStudentsInCountryOnly;
    let fit: Fit = "no";
    if (eu) fit = "best";
    else if (a.situation === "offer") fit = f.needsJobOffer && !intraCompany ? "best" : general ? "also" : "no";
    else if (a.situation === "transfer") fit = intraCompany ? "best" : f.needsJobOffer || general ? "also" : "no";
    else if (a.situation === "search") fit = general ? "best" : "no";
    else if (a.situation === "remote") fit = f.forRemoteWorkers ? "best" : general ? "also" : "no";
    else if (a.situation === "self") fit = f.forSelfEmployed ? "best" : general ? "also" : "no";
    else if (a.situation === "graduate") fit = f.forStudentsInCountryOnly ? "best" : general || f.needsJobOffer ? "also" : "no";
    if (fit === "no") {
      why.push(intraCompany ? "For employees transferred within their own company" : f.needsJobOffer ? "Needs a job offer from an employer there" : f.forSelfEmployed ? "For founders and the self-employed" : f.forRemoteWorkers ? "For remote workers with a foreign employer" : "Doesn't match how you plan to work");
    }
    if (nat === "maybe" && fit !== "no") why.push("Check that your citizenship is on the list");
    if (eu && fit === "best") why.unshift("No visa needed: EU citizens can live and work here");
    return { route: r, fit, why };
  });
  const order: Record<Fit, number> = { best: 0, also: 1, no: 2 };
  const prRank = (r: Route) => (r.pr === "yes" ? 0 : r.pr === "possible" ? 1 : 2);
  return out.sort((x, y) => order[x.fit] - order[y.fit] || prRank(x.route) - prRank(y.route));
}

export const periodText = (p: string | null) => (p === "year" ? "a year" : p === "month" ? "a month" : p === "hour" ? "an hour" : p ?? "");
export const prText = (pr: string) => (pr === "yes" ? "Can lead to permanent residence" : pr === "possible" ? "Can lead to permanent residence through another step" : "Temporary: doesn't lead to permanent residence on its own");
