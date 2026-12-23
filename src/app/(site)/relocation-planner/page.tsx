import Link from "next/link";
import { ChecklistOffer } from "@/components/checklist-offer";
import { magnetInfo } from "@/lib/magnet-info";
import { PLANNER } from "@/lib/magnets";
import { LeadCta } from "@/components/lead-cta";
import { CalendarCheck, FileCheck2, Home, ListChecks, Phone, Wallet } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Free printable relocation planner (PDF): moving abroad checklist",
  description: "Free 11-page relocation planner to print: decision checklist, documents tracker, moving budget worksheet, timeline and first-week checklist.",
  path: "/relocation-planner/",
});

const INSIDE = [
  { icon: ListChecks, title: "Decision checklist", text: "Visa route, budget and daily life questions to answer before you resign, sell or sign anything." },
  { icon: FileCheck2, title: "Documents tracker", text: "Originals, certified copies, translations and apostilles for every family member." },
  { icon: Wallet, title: "Relocation budget worksheet", text: "Before-you-go, on-arrival and buffer costs, in two currencies, estimate against actual." },
  { icon: CalendarCheck, title: "Timeline from six months out", text: "What to do at six, three, two and one month before, two weeks before and in moving week." },
  { icon: Home, title: "Home comparison sheet", text: "Compare three rentals side by side: costs, lease terms, commute, schools and checks." },
  { icon: Phone, title: "Admin, first weeks and contacts", text: "Accounts to close and open, your first week and first three months, and key contacts." },
];

export default function RelocationPlannerPage() {
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Tools", path: "/tools/" }, { name: "Relocation planner (PDF)", path: "/relocation-planner/" }]} />
      <PageHeader
        title="The Relocation Planner"
        intro="A free, printable workbook for moving abroad. Fill it in by hand or on a tablet, and keep every deadline, document and cost for your move in one place."
      />

      <ChecklistOffer magnet={magnetInfo(PLANNER)} headline="Get the free Relocation Planner by email" className="mb-12 max-w-3xl" />

      <h2 className="text-2xl font-bold">What&apos;s inside</h2>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {INSIDE.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-3xl border border-slate-200/80 bg-white p-6">
            <Icon className="h-6 w-6 text-orange-600" />
            <div className="mt-3 font-semibold text-navy-900">{title}</div>
            <p className="mt-1.5 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </div>

      <section className="mt-12 max-w-3xl">
        <h2 className="text-2xl font-bold">How to use it</h2>
        <div className="prose-ptr mt-3">
          <p>
            Start with the decision checklist. If any answer is &ldquo;not sure&rdquo;, that is your next task. Then begin the documents tracker early: official copies,
            translations and certifications are often the slowest part of a move.
          </p>
          <p>
            For the budget, our <Link href="/tools/relocation-budget-planner/">Relocation Budget Planner</Link> does the sums online, and the{" "}
            <Link href="/tools/salary-living-expense-calculator/">Salary &amp; Living-Expense Calculator</Link> shows what an offer leaves you each month. Looking for something shorter? See all our <Link href="/free-checklists/">free checklists</Link>. The planner is
            general: always check visa, tax and healthcare rules on the official government site for your destination, and note where and when you checked.
          </p>
        </div>
      </section>

      <LeadCta className="mt-12" />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "DigitalDocument",
          name: "The Relocation Planner",
          description: "Free printable relocation planner: decision checklist, documents tracker, budget worksheet, moving timeline and first-week checklist.",
          url: absoluteUrl("/relocation-planner/"),
          encodingFormat: "application/pdf",
          isAccessibleForFree: true,
          publisher: { "@type": "Organization", name: "PlanToRelocate" },
        }}
      />
    </Container>
  );
}
