import { ToolShell, toolMetadata } from "../_layout-parts";
import { VisaFinder } from "@/components/tools/visa-finder";
import { TOOLS } from "@/lib/tools/registry";
import { currentReader } from "@/lib/reader";

const tool = TOOLS.find((t) => t.slug === "work-visa-finder")!;
export function generateMetadata() {
  return toolMetadata(tool, "Work visa finder: which visa could I apply for in 10 countries?");
}

type Props = { searchParams: Promise<{ country?: string }> };

export default async function Page({ searchParams }: Props) {
  const { country } = await searchParams;
  const reader = await currentReader().catch(() => null);
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            We read each route&apos;s official government page (GOV.UK, USCIS and the State Department, IRCC, the Irish Department of Enterprise,
            Home Affairs, Make it in Germany, the IND, AIMA and the Portuguese consular service, the Ministry of Manpower, and the UAE&apos;s ICP and
            government portals) and recorded who each route is for: whether it needs a job offer, an age limit, a minimum qualification and any
            citizenship limit.
          </p>
          <ul>
            <li><strong>Best fit</strong> means the route is built for your situation and nothing in your answers rules you out.</li>
            <li><strong>Also worth a look</strong> means the route is open to you but is designed for a slightly different situation, for example a points-based route when you already have a job offer.</li>
            <li><strong>Probably doesn&apos;t fit</strong> lists the reason, such as an age limit or a citizenship list that doesn&apos;t include yours.</li>
          </ul>
          <p>
            Within each group, routes that lead to permanent residence come first. We check the minimum salary, fees and other criteria regularly, but
            your occupation, salary and personal history decide the outcome, so confirm every detail on the official page.
          </p>
        </>
      }
    >
      <div className="max-w-6xl">
        <VisaFinder initialCountry={country} signedIn={Boolean(reader)} />
      </div>
    </ToolShell>
  );
}
