import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { ChecklistOffer } from "@/components/checklist-offer";
import { JsonLd } from "@/components/json-ld";
import { MAGNETS } from "@/lib/magnets";
import { magnetInfo } from "@/lib/magnet-info";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Free moving abroad checklists (printable PDFs)",
  description: "Free printable checklists for moving abroad: documents, renting, job offers, packing and shipping, moving with kids or pets, your first 30 days and an 11-page relocation planner.",
  path: "/free-checklists/",
});

export default function FreeChecklistsPage() {
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Free checklists", path: "/free-checklists/" }]} />
      <PageHeader
        title="Free moving abroad checklists"
        intro="Printable PDFs to plan every part of your move, from paperwork to your first month. Enter your email and we'll send the checklist straight to your inbox, with our relocation newsletter. You can download it on the page too."
      />
      <div className="mb-16 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {MAGNETS.map((m) => (
          <div key={m.slug} id={m.slug} className="scroll-mt-28">
            <ChecklistOffer magnet={magnetInfo(m)} headline={m.title} />
          </div>
        ))}
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Free moving abroad checklists",
          url: absoluteUrl("/free-checklists/"),
          hasPart: MAGNETS.map((m) => ({ "@type": "DigitalDocument", name: m.title, description: m.blurb, encodingFormat: "application/pdf", isAccessibleForFree: true })),
        }}
      />
    </Container>
  );
}
