import { renderMarkdown } from "@/lib/markdown";
import { livePaths, unlinkDead } from "@/lib/live-links";
import { providerBySlug } from "@/lib/services";
import { ProviderCard } from "@/components/services";

/** A line containing only [[partner:slug]] becomes that provider's card (if it is published). */
export const PARTNER_LINE = /^\[\[partner:([a-z0-9-]+)\]\]\s*$/gm;
export const partnerSlugs = (md: string | null | undefined) => [...(md ?? "").matchAll(PARTNER_LINE)].map((m) => m[1]);

export async function Prose({ markdown, className }: { markdown: string | null | undefined; className?: string }) {
  const live = await livePaths();
  const src = unlinkDead(markdown ?? "", live);
  const html = (s: string) => ({ __html: renderMarkdown(s) });
  if (!partnerSlugs(src).length) return <div className={`prose-ptr ${className ?? ""}`} dangerouslySetInnerHTML={html(src)} />;

  // Split around partner lines: odd indexes are slugs.
  const parts = src.split(/^\[\[partner:([a-z0-9-]+)\]\]\s*$/m);
  const providers = await Promise.all(parts.map((p, i) => (i % 2 ? providerBySlug(p) : null)));
  return (
    <div className={className}>
      {parts.map((p, i) => {
        if (i % 2 === 0) return p.trim() ? <div key={i} className="prose-ptr" dangerouslySetInnerHTML={html(p)} /> : null;
        const provider = providers[i];
        return provider ? (
          <div key={i} className="not-prose my-6 max-w-xl">
            <ProviderCard p={provider} compact />
          </div>
        ) : null;
      })}
    </div>
  );
}
