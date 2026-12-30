/**
 * On-page checks that a guide actually targets its primary keyword. Long-tail keywords ("monthly budget single
 * person dubai") rarely appear word for word in a natural title, so the check is on the keyword's meaningful words,
 * in any order and with simple plural/verb endings ignored, rather than on the exact phrase.
 */

const STOP = new Set(
  "a an and are as at be best by can complete do does guide for from how i in is it its my of on or the to vs what when where which who why with you your".split(" "),
);

/** Lowercase word stems, so "costs", "costing" and "cost" match. */
function stems(text: string): string[] {
  return (text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g) ?? []).map((w) =>
    w.length > 4 ? w.replace(/(ies|ing|ed|es|s)$/, (m) => (m === "ies" ? "y" : "")) : w,
  );
}

export function keywordTerms(keyword: string): string[] {
  return [...new Set(stems(keyword).filter((w) => !STOP.has(w)))];
}

/** Share of the keyword's meaningful words that appear in the text (1 when the keyword has none). */
export function keywordCoverage(keyword: string, text: string): number {
  const terms = keywordTerms(keyword);
  if (!terms.length) return 1;
  const have = new Set(stems(text));
  return terms.filter((t) => have.has(t)).length / terms.length;
}

/** The opening of the body: the first ~120 words of prose, skipping headings, images and blank lines. */
export function openingText(markdown: string, words = 120): string {
  const prose = markdown
    .split("\n")
    .filter((l) => l.trim() && !/^\s*(#|!\[|<|---|\|)/.test(l))
    .join(" ");
  return prose.split(/\s+/).slice(0, words).join(" ");
}

export const MIN_FAQS = 3;

/** Not blocking: worth doing for the click-through rate, since Google bolds the searched words in the snippet. */
export function keywordHints(a: { keyword: string | null; metaDescription: string | null }): string[] {
  if (!a.keyword || !a.metaDescription) return [];
  return keywordCoverage(a.keyword, a.metaDescription) < 0.5 ? [`Work the words of "${a.keyword}" into the meta description: Google bolds them in the result.`] : [];
}

/** What a guide still needs for its keyword and for "People also ask" before publishing. */
export function keywordProblems(a: { keyword: string | null; title: string; metaTitle: string | null; metaDescription: string | null; body: string; faqs: unknown }, minFaqs = MIN_FAQS): string[] {
  const p: string[] = [];
  if (a.keyword) {
    const k = a.keyword;
    const inTitles = Math.max(keywordCoverage(k, a.title), keywordCoverage(k, a.metaTitle ?? ""));
    if (inTitles < 0.75) p.push(`the primary keyword "${k}" in the title or meta title (most of its words)`);
    if (keywordCoverage(k, openingText(a.body)) < 0.75) p.push(`the primary keyword "${k}" in the opening paragraph`);
  }
  const faqs = Array.isArray(a.faqs) ? a.faqs.length : 0;
  if (faqs < minFaqs) p.push(`at least ${minFaqs} FAQs, for "People also ask" (has ${faqs})`);
  return p;
}
