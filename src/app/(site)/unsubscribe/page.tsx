import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { UnsubscribeForm } from "./form";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ e?: string; t?: string }> }) {
  const { e = "", t = "" } = await searchParams;
  return (
    <Container>
      <PageHeader title="Unsubscribe" intro={e ? `Stop all emails from PlanToRelocate to ${e}?` : "Please use the unsubscribe link in one of our emails."} />
      <div className="mb-20">{e && t && <UnsubscribeForm e={e} t={t} />}</div>
    </Container>
  );
}
