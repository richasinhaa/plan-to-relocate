import { Approx } from "@/components/currency";
import type { CostItem, CostItemDefinition } from "@prisma/client";
import { Badge } from "@/components/ui";
import { CATEGORY_LABELS } from "@/lib/site";
import { formatDate, formatMoney } from "@/lib/format";

type Fig = CostItem & { definition: CostItemDefinition };
const TONE = { OFFICIAL: "official", THIRD_PARTY: "estimate", OWN_RESEARCH: "own" } as const;
const LABEL = { OFFICIAL: "Official", THIRD_PARTY: "Published data", OWN_RESEARCH: "Own research" } as const;

export function CostTable({ figures }: { figures: Fig[] }) {
  const groups = new Map<string, Fig[]>();
  for (const f of figures) groups.set(f.definition.category, [...(groups.get(f.definition.category) ?? []), f]);
  return (
    <div className="space-y-8">
      {[...groups.entries()].map(([cat, items]) => (
        <section key={cat}>
          <h2 className="mb-3 text-xl font-bold">{CATEGORY_LABELS[cat] ?? cat}</h2>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <ul className="divide-y divide-slate-100">
              {items.map((f) => (
                <li key={f.id} className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-6">
                  <div>
                    <div className="font-medium text-navy-900">{f.definition.label}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <Badge tone={TONE[f.sourceType]}>{LABEL[f.sourceType]}</Badge>
                      <a href={f.sourceUrl} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-navy-900">
                        {f.sourceName}
                      </a>
                      <span>· {f.referencePeriod}</span>
                      <span>· checked {formatDate(f.retrievedOn)}</span>
                    </div>
                  </div>
                  <div className="tabular text-lg font-semibold text-navy-900 sm:text-right">
                    {formatMoney(Number(f.value), f.currencyCode)}
                    <div><Approx value={Number(f.value)} currency={f.currencyCode} /></div>
                    {f.valueLow && f.valueHigh && (
                      <div className="text-xs font-normal text-slate-500">
                        range {formatMoney(Number(f.valueLow), f.currencyCode)}–{formatMoney(Number(f.valueHigh), f.currencyCode)}
                      </div>
                    )}
                    <div className="text-xs font-normal text-slate-500">{f.definition.unit}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
}
