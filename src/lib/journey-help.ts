import { MAGNETS } from "@/lib/magnets";
import { SERVICE_CATEGORIES, liveServiceCountries, serviceCountry } from "@/lib/services";
import { TOOLS } from "@/lib/tools/registry";
import type { Cluster } from "@/lib/clusters";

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
    else if (type === "compare") link = toolLink("city-comparison", "Compare two cities");
    else if (type === "planner") link = { href: "/relocation-planner/", label: "Printable relocation planner", kind: "checklist" };
    else if (type === "get-help") link = { href: "/get-relocation-help/", label: "Get help with your move", kind: "help" };
    else if (type === "checklist") {
      const m = MAGNETS.find((x) => x.slug === arg);
      if (m) link = { href: `/free-checklists/#${m.slug}`, label: `Free ${m.short} (PDF)`, kind: "checklist" };
    } else if (type === "service" && live.length) {
      const cat = SERVICE_CATEGORIES.find((x) => x.key === arg);
      if (cat) link = own ? { href: `/services/${own.slug}/#${cat.key.toLowerCase()}`, label: `${cat.label} in ${own.inName}`, kind: "service" } : { href: "/services/", label: cat.label, kind: "service" };
    }
    if (link && !out.some((o) => o.href === link.href)) out.push(link);
  }
  return out;
}
