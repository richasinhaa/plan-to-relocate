import { MAGNETS } from "@/lib/magnets";
import { SERVICE_CATEGORIES, liveServiceCountries, serviceCountry } from "@/lib/services";
import { TOOLS } from "@/lib/tools/registry";
import type { Cluster } from "@/lib/clusters";
import { VISA_COUNTRIES } from "@/lib/tools/visa-finder";
import { COUNTRIES } from "@/lib/tools/take-home";
import { DESTINATIONS } from "@/lib/tools/shipping";

const TAX_COUNTRIES = new Set(COUNTRIES.map((c) => c.slug));
const SHIP_COUNTRIES = new Set(DESTINATIONS.map((d) => d.slug));

/** The rent calculator's default place for each destination country. */
export const RENT_PLACE: Record<string, string> = {
  "united-states": "us-ny", canada: "ca-on", "united-kingdom": "uk-eng", ireland: "ie", netherlands: "nl", germany: "de",
  portugal: "pt", australia: "au-nsw", singapore: "sg", "united-arab-emirates": "ae-dxb",
};

export type HelpLink = { href: string; label: string; kind: "tool" | "checklist" | "service" | "help" };

const toolLink = (slug: string, label: string): HelpLink | null => (TOOLS.some((t) => t.slug === slug) ? { href: `/tools/${slug}/`, label, kind: "tool" } : null);

/** The tools, checklists and services to offer at one step of a journey (clusters.json "help"), with dead links left out. */
export async function stageHelp(c: Pick<Cluster, "countries">, help: string[] | undefined): Promise<HelpLink[]> {
  if (!help?.length) return [];
  const live = await liveServiceCountries();
  // A destination journey links straight to its country's directory when that page is live.
  const own = (c.countries ?? []).map((s) => serviceCountry(s)).find((s) => s && live.some((l) => l.slug === s.slug));
  const out: HelpLink[] = [];
  for (const h of help) {
    const [type, arg] = h.split(":");
    let link: HelpLink | null = null;
    if (type === "budget") link = toolLink("relocation-budget-planner", "Relocation cost calculator");
    else if (type === "salary") link = toolLink("salary-living-expense-calculator", "Salary calculator");
    else if (type === "pay") {
      const one = c.countries?.length === 1 ? c.countries[0] : null;
      link = toolLink("take-home-pay-calculator", "Take-home pay calculator");
      if (link && one && TAX_COUNTRIES.has(one)) link = { ...link, href: `${link.href}?country=${one}` };
    }
    else if (type === "compare") link = toolLink("city-comparison", "Compare two cities");
    else if (type === "quiz") link = toolLink("where-should-i-move-quiz", "Where should I move? quiz");
    else if (type === "visa") {
      const one = c.countries?.length === 1 ? c.countries[0] : null;
      link = toolLink("work-visa-finder", "Work visa finder");
      if (link && one && VISA_COUNTRIES[one]) link = { ...link, href: `${link.href}?country=${one}` };
    } else if (type === "rent") {
      const place = c.countries?.length === 1 ? RENT_PLACE[c.countries[0]] : undefined;
      link = toolLink("rent-affordability-calculator", "Rent affordability calculator");
      if (link && place) link = { ...link, href: `${link.href}?place=${place}` };
    }
    else if (type === "ship") {
      const one = c.countries?.length === 1 ? c.countries[0] : null;
      link = toolLink("shipping-cost-calculator", "Shipping cost calculator");
      if (link && one && SHIP_COUNTRIES.has(one)) link = { ...link, href: `${link.href}?country=${one}` };
    }
    else if (type === "planner") link = { href: "/relocation-planner/", label: "Printable relocation planner", kind: "checklist" };
    else if (type === "get-help") link = { href: "/get-relocation-help/", label: "Get help with your move", kind: "help" };
    else if (type === "checklist") {
      const m = MAGNETS.find((x) => x.slug === arg);
      if (m) link = { href: `/free-checklists/#${m.slug}`, label: `${m.short[0].toUpperCase()}${m.short.slice(1)} (PDF)`, kind: "checklist" };
    } else if (type === "service" && live.length) {
      const cat = SERVICE_CATEGORIES.find((x) => x.key === arg);
      if (cat) link = own ? { href: `/services/${own.slug}/#${cat.key.toLowerCase()}`, label: `${cat.label} in ${own.inName}`, kind: "service" } : { href: "/services/", label: cat.label, kind: "service" };
    }
    if (link && !out.some((o) => o.href === link.href)) out.push(link);
  }
  return out;
}
