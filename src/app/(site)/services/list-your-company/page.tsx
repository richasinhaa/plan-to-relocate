import { BadgeCheck, ClipboardCheck, Tag } from "lucide-react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, PageHeader } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { SERVICE_CATEGORIES, SERVICE_COUNTRIES } from "@/lib/services";
import { ApplyForm } from "./apply-form";

export const metadata = pageMetadata({
  title: "List your relocation company",
  description: "Movers, relocation companies, immigration advisers, insurers and other relocation providers can apply to be listed in our checked services directory.",
  path: "/services/list-your-company/",
});

export default function ListYourCompany() {
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Relocation services", path: "/services/" }, { name: "List your company", path: "/services/list-your-company/" }]} />
      <PageHeader
        title="List your relocation company"
        intro="People planning a move abroad use our directory to find movers, relocation help, immigration advice, insurance and more. If you serve them well, apply to be listed."
      />
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <ApplyForm
          categories={SERVICE_CATEGORIES.filter((c) => c.key !== "OTHER").map((c) => ({ value: c.key, label: c.label })).concat({ value: "OTHER", label: "Something else" })}
          countries={[...SERVICE_COUNTRIES.map((c) => ({ value: c.slug, label: c.name })), { value: "other", label: "Other countries" }]}
        />
        <aside className="space-y-4">
          {[
            { icon: ClipboardCheck, title: "How we check", text: "We look every applicant up on the official register for its field, where one exists, and note what we checked and when on the listing." },
            { icon: BadgeCheck, title: "Who we list", text: "Companies that are licensed or registered where the law requires it, with clear prices and terms. We don't list everyone who applies." },
            { icon: Tag, title: "Paid and affiliate listings", text: "Some listings are paid or affiliate links. They're always labelled, and they never change what our guides say." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-3xl border border-slate-200/80 bg-white p-5">
              <Icon className="h-5 w-5 text-orange-600" aria-hidden />
              <div className="mt-2 font-semibold text-navy-900">{title}</div>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
          <p className="px-1 text-sm text-slate-600">
            Read <Link href="/how-we-make-money/" className="underline">how we make money</Link> and our <Link href="/editorial-policy/" className="underline">editorial policy</Link>.
          </p>
        </aside>
      </div>
    </Container>
  );
}
