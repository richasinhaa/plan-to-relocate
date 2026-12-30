import { countInternalLinks } from "@/lib/admin";
import { keywordProblems } from "@/lib/keyword-checks";
import { MIN_ARTICLE_WORDS } from "@/lib/site";

/** What an article still needs before it can be published. Shared by the publish action and the publish queue. */
export const MIN_NEWS_WORDS = 450;
export const MIN_NEWS_FAQS = 2;

export function publishProblemsFor(a: {
  keyword: { keyword: string } | null;
  title: string;
  faqs: unknown;
  metaTitle: string | null;
  metaDescription: string | null;
  sources: { sourceType: string }[];
  featuredImage: { alt: string } | null;
  body: string;
  isNews?: boolean;
}): string[] {
  const p: string[] = [];
  if (!a.keyword) p.push("primary keyword");
  if (!a.metaTitle || a.metaTitle.length > 60) p.push("meta title (1–60 characters)");
  if (!a.metaDescription || a.metaDescription.length > 155) p.push("meta description (1–155 characters)");
  if (a.sources.length < 3) p.push(`at least 3 sources (has ${a.sources.length})`);
  else if (a.sources.filter((s) => s.sourceType === "OFFICIAL").length < 2) p.push("at least 2 official sources");
  if (!a.featuredImage) p.push("a featured image");
  else if (!a.featuredImage.alt.trim()) p.push("alt text on the featured image");
  if (countInternalLinks(a.body) < 3) p.push("at least 3 internal links in the body");
  const words = a.body.split(/\s+/).filter(Boolean).length;
  // News stories are short by design (about 500–900 words); guides need a fuller body.
  const minWords = a.isNews ? MIN_NEWS_WORDS : MIN_ARTICLE_WORDS;
  if (words < minWords) p.push(`a fuller body (${words} of at least ${minWords} words)`);
  p.push(...keywordProblems({ ...a, keyword: a.keyword?.keyword ?? null }, a.isNews ? MIN_NEWS_FAQS : undefined));
  return p;
}
