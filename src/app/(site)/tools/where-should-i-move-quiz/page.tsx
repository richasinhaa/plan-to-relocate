import { ToolShell, toolMetadata } from "../_layout-parts";
import { MoveQuiz } from "@/components/tools/move-quiz";
import { TOOLS } from "@/lib/tools/registry";
import { currentReader } from "@/lib/reader";
import { cleanAnswers } from "@/lib/tools/quiz";

const tool = TOOLS.find((t) => t.slug === "where-should-i-move-quiz")!;
export function generateMetadata() {
  return toolMetadata(tool, "Where should I move? A quiz that ranks 10 countries for you");
}

export default async function Page() {
  const reader = await currentReader().catch(() => null);
  const saved = reader?.quiz ? cleanAnswers(JSON.stringify((reader.quiz as { answers?: unknown }).answers ?? null)) : null;
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            Each country gets a score from 0 to 1 on every factor below, using the same official source for all ten. Your answers set how much each
            factor counts, and the match is the weighted average, shown as a percentage.
          </p>
          <ul>
            <li><strong>Cost of living:</strong> World Bank price level index for household consumption (ICP 2021). Counts more when your budget is tight.</li>
            <li><strong>Jobs:</strong> unemployment rate, ILO modelled estimates (2025).</li>
            <li><strong>Safety:</strong> intentional homicide rate, UNODC (latest year, 2021 to 2023), on a log scale.</li>
            <li><strong>Tax:</strong> top personal income tax rate (OECD 2025; national sources for Singapore and the UAE).</li>
            <li><strong>Healthcare, schools and settling:</strong> what the official health, education and immigration sites say newcomers on work visas can use, and how many years it takes to settle and become a citizen.</li>
            <li><strong>Language and climate:</strong> whether English is the everyday language, and the main city&apos;s 1991–2020 climate normals.</li>
            <li><strong>Work:</strong> whether there are visa routes for how you plan to work (without a job offer, remote or self-employed), from our research of official immigration sites.</li>
          </ul>
          <p>Each priority you pick adds extra weight to that factor. Time difference uses your home country&apos;s main time zone.</p>
        </>
      }
    >
      <div className="max-w-5xl">
        <MoveQuiz signedIn={Boolean(reader)} saved={saved} />
      </div>
    </ToolShell>
  );
}
