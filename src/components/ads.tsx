import { getAdSettings } from "@/lib/data";
import { AdSenseLoader, AdUnit } from "./ads-client";

export type AdPosition = "article-top" | "article-mid" | "article-end" | "guide-mid" | "data-end" | "hub-mid" | "tool-end";

type SlotMap = Partial<Record<AdPosition, string>>;

/** AdSense loader: only rendered when ads are switched on in the admin and a publisher ID is set. */
export async function AdsScript({ path }: { path: string }) {
  const s = await getAdSettings();
  if (!s?.enabled || !s.publisherId) return null;
  if (s.adFreePaths.some((p) => path.startsWith(p))) return null;
  return <AdSenseLoader src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(s.publisherId)}`} />;
}

/** A manual ad unit at a defined position. Renders nothing unless that position has an ad-slot ID in the admin. */
export async function AdSlot({ position, path, disabled }: { position: AdPosition; path: string; disabled?: boolean }) {
  if (disabled) return null;
  const s = await getAdSettings();
  if (!s?.enabled || !s.publisherId) return null;
  if (s.adFreePaths.some((p) => path.startsWith(p))) return null;
  const slot = ((s.templateSlots ?? {}) as SlotMap)[position];
  if (!slot) return null;
  return (
    <aside aria-label="Advertisement" className="my-8">
      <div className="mb-1 text-center text-[11px] uppercase tracking-wider text-slate-400">Advertisement</div>
      <AdUnit client={s.publisherId} slot={slot} />
    </aside>
  );
}
