import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { cache } from "react";

export type ToolContent = {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  guide: string;
  faqs: { q: string; a: string }[];
  sources: { title: string; publisher: string; url: string; sourceType: string; accessedOn: string }[];
  factCheck?: { checkedOn: string; result: string };
};

/** Guide, FAQs and metadata for a calculator from src/content/tools/{slug}.json, once it has passed fact-checking. */
export const toolContent = cache((slug: string): ToolContent | null => {
  const file = path.join(process.cwd(), "src/content/tools", `${slug}.json`);
  if (!existsSync(file)) return null;
  try {
    const c = JSON.parse(readFileSync(file, "utf8")) as ToolContent;
    return c.factCheck?.result === "PASS" ? c : null;
  } catch {
    return null;
  }
});
