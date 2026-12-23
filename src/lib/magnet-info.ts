import { magnetCover, magnetFile, magnetFor, type Magnet } from "@/lib/magnets";
import type { MagnetInfo } from "@/components/checklist-offer";

/** What the client-side offer box needs about a checklist (RegExps can't cross to the client). */
export const magnetInfo = (m: Magnet): MagnetInfo => ({ slug: m.slug, title: m.title, blurb: m.blurb, pages: m.pages, cover: magnetCover(m), file: magnetFile(m) });
export const magnetInfoFor = (text: string) => magnetInfo(magnetFor(text));
