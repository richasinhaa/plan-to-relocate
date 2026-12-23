import Link from "next/link";
import { Calculator, FileDown, LifeBuoy, Handshake, type LucideIcon } from "lucide-react";
import type { HelpLink } from "@/lib/journey-help";

const ICON: Record<HelpLink["kind"], LucideIcon> = { tool: Calculator, checklist: FileDown, service: Handshake, help: LifeBuoy };

/** "Helpful at this stage": the tools, checklists and services that fit one step of a journey. */
export function StepHelp({ links, className = "", title = "Helpful at this stage" }: { links: HelpLink[]; className?: string; title?: string }) {
  if (!links.length) return null;
  return (
    <div className={`rounded-2xl bg-orange-50/70 p-3 sm:p-4 ${className}`}>
      <div className="text-xs font-semibold uppercase tracking-wide text-orange-800">{title}</div>
      <ul className="mt-2 flex flex-wrap gap-2">
        {links.map((l) => {
          const Icon = ICON[l.kind];
          return (
            <li key={l.href}>
              <Link href={l.href} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-navy-900 ring-1 ring-orange-200 transition hover:bg-orange-100">
                <Icon className="h-4 w-4 text-orange-600" aria-hidden /> {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
