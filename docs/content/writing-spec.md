# Article writing spec (PlanToRelocate)

Every article is a **draft**: a human adds images, fact-checks and publishes. Write it so the fact-checker's job is quick: every figure has a dated, linked source.

## Output
One JSON file per article: `src/content/articles/{n}-{slug}.json` (n = roadmap number, from `src/content/roadmap.json`).

```json
{
  "n": 1,
  "pillar": "COST_OF_LIVING",
  "slug": "salary-to-live-comfortably-london",
  "title": "…",
  "primaryKeyword": "…",            // exactly as in roadmap.json
  "secondaryKeywords": ["…"],       // 3–6 natural variants / long-tail
  "metaTitle": "…",                 // ≤ 60 characters, includes the primary keyword or a close form
  "metaDescription": "…",           // 120–155 characters, specific, no clickbait
  "summary": "- …\n- …",            // "Key takeaways": 3–5 Markdown bullets
  "body": "…",                      // Markdown, 1,500–2,000 words
  "faqs": [{ "q": "…", "a": "…" }], // 4–6; answers 40–90 words, not copied from the body
  "sources": [{ "title": "…", "publisher": "…", "url": "https://…", "sourceType": "OFFICIAL", "accessedOn": "2026-12-21" }],
  "hasImmigrationInfo": false,
  "factCheckNotes": ["…"]           // the claims a checker should verify first (figures, dates, rules)
}
```
`sourceType`: `OFFICIAL` (government, statistics agency, regulator, World Bank/OECD/UN), `THIRD_PARTY` (reputable non-official), `OWN_RESEARCH` (not used by writers).

Run `node scripts/check-articles.mjs` and fix everything it reports.

## Research rules (non-negotiable)
- **Never invent a number, rule, fee, date, quote, study or person.** If you cannot verify something from a source you actually opened, leave it out or say plainly that it varies and where to check.
- **Official sources first**: World Bank, OECD, UN, national statistics offices, tax authorities, official immigration departments, regulators, education agencies. Third-party data only when no official source exists, and say it is an estimate.
- **Date every figure** in the text, with the period it covers: "median full-time earnings were £39,039 in April 2025 (ONS ASHE)". Prefer the latest official release available today (21 December 2026); say which period it is.
- **Currencies**: ISO code on first mention ("AED 8,500"); give conversions only with the rate and its date, or not at all.
- **Immigration/visa content**: summarise and link to the official page, include "checked on {date}", end that section with: *Rules change often. Check the official page before you apply; this is general information, not immigration advice.* Set `hasImmigrationInfo: true`.
- **Tax, money, legal**: general information only. No personal recommendations, no product picks, no "best bank/insurer". Point to the official source or a regulated adviser.
- **Worked examples** must be labelled "Illustrative example", show every assumption, and use only figures cited elsewhere in the article.
- No fabricated personal experience ("when I moved…"), no fake testimonials, no invented case studies. Write as the publication ("we").
- Do not copy text from any source. Paraphrase and add analysis; short quotations of law or official wording are fine if quoted and linked.

## Writing and SEO
- American English for all new pages (owner decision, 21 December 2026; see "Market priority and spelling" below). Warm, friendly and precise (see "Warm, friendly voice" below). Short paragraphs (2–4 sentences). No hype.
- Use the **primary keyword** naturally in: the title, the first 100 words, at least one `##` heading, and the meta title. Use secondary keywords where they read naturally. No stuffing.
- Structure: opening paragraph that answers the question directly → `##` sections (H3 `###` allowed) → practical steps/checklists or a table where useful → "Illustrative example" where relevant → a short "Next steps" section linking our tools.
- No H1 in the body (the page title is the H1). No raw HTML. Markdown tables are fine.
- **Internal links: at least 4**, relative with trailing slash, only to:
  - tools: `/tools/salary-living-expense-calculator/`, `/tools/relocation-budget-planner/`, `/tools/city-comparison/`
  - `/methodology/`
  - roadmap articles: `/{section-slug}/{slug}/` from `roadmap.json` (section slugs: where-to-live, cost-of-living, relocation, housing, career, money, education, lifestyle)
  - city/country guides: `/cities/{london|manchester|dubai|abu-dhabi|toronto|vancouver|sydney|melbourne|dublin|amsterdam|singapore|lisbon}/`, `/countries/{united-kingdom|united-arab-emirates|canada|australia|ireland|netherlands|singapore|portugal}/`
  Links to pages that are not live yet are shown as plain text automatically until those pages are published, so link to the right roadmap articles freely. Use the roadmap's planned links as a starting point.
- **External links**: link official sources inline where the figure or rule is stated. Every `sources[]` entry must be a page you opened.
- Avoid filler and AI clichés ("in today's fast-paced world", "delve", "navigate the complexities", "it's important to note", "unlock", "game-changer").
- Do not target keywords owned by other pages: "cost of living in {city}" (city data page), "moving to / living in {city}" (city guide), "{city} vs {city}" (comparison page).

---

# Destination and section content

Same research rules as articles (official sources, dated figures, no invented facts, American English for new pages, immigration disclaimer where relevant). Links: same allowed internal paths. These are drafts; an editor publishes them.

## Section intros: `src/content/sections.json`
Array of 8 objects, one per section:
`{ "pillar": "COST_OF_LIVING", "title": "Cost of Living", "intro": "…", "metaTitle": "…(≤60)", "metaDescription": "…(110–155)" }`
`intro`: 150–250 words of Markdown explaining what the section covers and how to use it, linking 2–4 tools/roadmap articles. No figures needed.

## Country overviews: `src/content/countries/{slug}.json`
`{ "slug": "canada", "metaTitle": "…", "metaDescription": "…", "overview": "…", "snapshot": { "Capital": "Ottawa", "Currency": "Canadian dollar (CAD)", "Official languages": "English, French", "Population": "41.5 million (Statistics Canada, Q3 2025)" }, "sources": [ … as articles … ] }`
`overview`: 800–1,200 words of Markdown with `##` sections: who moves there and why; work and visas (summary + official links + disclaimer); cost of living and housing (dated official figures); healthcare and schools (how the system works for newcomers); money and tax basics (general info); the cities we cover. Targets "moving to {country}" / "{country} relocation guide".
`snapshot` values must be verifiable; include source and period for any statistic.

## City guides: `src/content/cities/{slug}.json`
`{ "slug": "london", "metaTitle": "…", "metaDescription": "…", "guide": { "overview": "…", "neighbourhoods": "…", "transport": "…", "climate": "…", "pros": "…", "cons": "…" }, "snapshot": { "Population": "…", "Time zone": "Europe/London", … }, "sources": [ … ] }`
Each guide section: 150–350 words of Markdown (bullets allowed). Targets "living in {city}" / "moving to {city}" (not "cost of living in {city}", which is the data page; link to `/cities/{slug}/cost-of-living/` instead).
- neighbourhoods: describe areas factually (character, housing type, transport links); no crime claims without official data.
- transport: official operator names, fare systems and passes, with dated fares from the operator.
- climate: national met-office climate averages with the period.
- pros / cons: balanced, specific, sourced where factual.

Validate with `node scripts/check-destinations.mjs`.

## Verification pass (required before a draft is committed)

Every article is double-checked by a second, independent pass before it is committed:

1. Re-open every source URL. Confirm each figure, date, rate, currency and name in the body, summary and FAQs against the page itself (not a search snippet).
2. Correct anything that doesn't match. Remove or reword any claim that can't be confirmed from a page that opens. Recalculate all worked examples.
3. Check sources are the latest edition available, and that the date stated for each figure is the reference period on the source.
4. Re-run `node scripts/check-articles.mjs {n}`.
5. Record the result in the JSON:
   `"factCheck": { "checkedOn": "YYYY-MM-DD", "result": "PASS", "unresolved": [] }`
   `PASS` only when nothing is left unconfirmed. Keep useful notes (e.g. "own arithmetic", "update when the January ONS release is out") in `factCheckNotes`.

Only articles with `result: PASS` are committed.

## Sounding human, not mass-produced (owner rule, 21 December 2026)

- **Titles** carry a long-tail phrase a real person searches for, worked in naturally, and are specific (a reader, a situation, a number, a year where the data supports it). No two titles share an opening pattern; no "X explained", "complete/ultimate guide", "everything you need to know". The meta title uses different wording from the title.
- **Openings** start with the concrete answer, a specific fact or the reader's situation. Never "On our numbers", "In this guide", "This article", "If you're thinking of", or the keyword as the first words.
- **Headings** are specific to the article. No generic headings ("Next steps", "Illustrative example", "Conclusion", "Key takeaways", "What we mean by…", "How we define…") and no heading used in another article.
- **Voice**: a friend who knows this move well and has checked every number: warm, concrete, plain, varied sentence length, structure that differs from sibling articles (see "Warm, friendly voice" below). Internal links sit where they help in the text rather than in a closing list.
- **Banned words**: delve, navigate, landscape, realm, tapestry, embark, journey, seamless, robust, crucial, unlock, game-changer, in today's, it's important/worth noting, whether you're, look no further, rest assured, comprehensive, ultimate, moreover, furthermore, in conclusion, plays a key role.

`scripts/check-articles.mjs` enforces these, including duplicate titles patterns and headings across all articles.

## Market priority and spelling (owner decision, 21 December 2026)

- **Priority order for new content:** USA first, then Canada, then Europe, then the Middle East.
- **US readers, both directions, equally:** people moving *to* the USA (from India, the UK, Europe and elsewhere) and Americans moving *abroad* (to Canada, Europe, the Middle East). Alternate batches or mix within a batch so both get covered.
- **American English for all new pages** (color, apartment, center, organize; dates like December 21, 2026; $ amounts first where a US comparison is given). Existing British-English pages will be converted in a dedicated pass. Conversion changes spelling and wording only, never figures, sources or meaning. Local terms that are official names stay as they are (e.g. "Tenancy Deposit Scheme", "council tax", "flat" when quoting a UK body).
- US immigration topics (H-1B, L-1, green cards, ESTA, SSN) are general information from official sources (USCIS, State Department, SSA, IRS) with the immigration disclaimer, never advice on an individual case.

## E-E-A-T: experience, expertise, authority, trust (owner rule, December 22, 2026)

Google judges relocation, money and immigration pages by E-E-A-T. Every article must earn it honestly:

- **Experience, without inventing it.** Never write invented first-hand experience: no "when I moved", "we relocated", "a reader told us", "in my experience", case studies or quotes from people who don't exist. Show practical, on-the-ground knowledge instead, taken from official process pages: the form numbers, which office or website, what to bring, the order of steps, official wait times, the mistakes official bodies warn about (CFPB, FTC, tenancy boards). Worked examples are fine when labeled as illustrations with stated assumptions.
- **Expertise.** Explain why a rule works the way it does, name the exact law, regulation or section (e.g. "8 U.S.C. 1305(a)", "RCW 59.18.610"), show every calculation, and say what changes the answer for different readers.
- **Authority.** Cite primary sources in the text itself, not only in the source list: name the agency, the document and its date next to the figure. Prefer the law or the agency over summaries of it.
- **Trust.** Say who the article is for and what it does not cover, state limitations and assumptions plainly, give the date each figure applies to and when it is due to change, and keep the required disclaimers. Commercial links never change what the article recommends; the article recommends no specific provider.
- **People.** Bylines and reviewer names are set by the owner in admin. Writers never add a person's name, title or credentials to an article.

## Keeping figures current (owner rule, December 22, 2026)

Costs, fees and rules change within months, so numbers are used sparingly and every one is tracked.

**Fewer, better numbers**
- Use a number only where the reader needs it to decide or act (a fee they pay, a threshold they must meet, a
  budget line). Do not add numbers for colour.
- Every number says when it applies ("as of January 2027", "for the 2027 tax year") and comes from a listed source.
- Everyday prices (rent, groceries, utilities, transport) are given as a dated range from an official or named
  source, not a single precise figure, unless the source gives one fixed price (a fare, a fee).
- Never hard-code exchange rates: give amounts in the local currency and link to a live converter or the
  site's calculators. A conversion, where needed, states the rate and its date.
- Where an official calculator or fee finder exists (USCIS fee calculator, IRS tools, IRCC fee list), link to it
  next to the figure.
- Do not repeat the same figure in several places in one article; say it once and refer back.

**The figure register (required for every new article)**
Each article in `src/content/articles/` has a matching `src/content/figures/<same file name>.json` listing every
figure that can go out of date: exact quote, value, as-of date, source, how it changes
(SCHEDULED / IRREGULAR / MARKET / STABLE) and its next check date. The format and rules are in
`scripts/check-figures.mjs`; run `node scripts/check-figures.mjs <n>` before committing. The site uses the soonest
next check as the article's review date, lists due articles on the admin dashboard, and shows readers a
"Some figures may have changed" notice once an article is past due.

**Monthly refresh**
Once a month every published article with a figure due (or overdue) is re-checked against its sources with the same
independent verification pass as new drafts. Changed figures are corrected in the article (via the admin for
published articles), the register's asOf and nextCheck are moved on, and "Last updated" changes only when a
figure or rule actually changed.

## Infographic for every guide (owner rule, December 28, 2026)

Every guide has one infographic, drawn at the middle of the guide and offered as a 1000×1500 image to save to
Pinterest or download (`/infographic/<section>/<slug>.jpg`). Write it with the guide, in
`src/content/infographics/{n}-{slug}.json` (same file name as the guide):

```json
{ "article": "{n}-{slug}", "pillar": "MONEY", "slug": "{slug}", "type": "stats",
  "title": "Short headline (max 70)", "subtitle": "One line of context (optional, max 140)",
  "items": [{ "value": "€50,700", "label": "2026 EU Blue Card salary floor", "note": "optional" }],
  "source": "Short attribution (max 80), e.g. BAMF and BMF", "asOf": "December 2026" }
```

- Pick the type that fits the guide: `stats` (3–6 key numbers: value max 18, label max 60, note max 70),
  `steps` (3–7 steps in order: title max 70, text max 120), `compare` (`"columns": [A, B]`, 3–7 `rows` of
  `{ label, a, b }`, each max 30, label max 32) or `checklist` (4–8 items, max 90 each).
- Only facts the guide itself states: every number must appear in the guide's text, written the same way
  (`node scripts/check-infographics.mjs {n}` fails otherwise). No new figures, no advice the guide doesn't give.
- Keep the guide's own caveats short ("our estimate", "2026 rates"), American English, no mention of AI.
- When a figure in the guide changes, change it in the infographic too.

## Warm, friendly voice (owner rule, December 28, 2026)

Write like a friendly, knowledgeable person talking to someone in the middle of a big move: warm and encouraging, never a textbook and never bossy. Accuracy rules don't change; only the way we say things does.

- **Talk with the reader, not at them.** Use "you" and "we", and contractions (you'll, it's, don't, we've). Acknowledge how the reader may feel where it's natural ("This part trips a lot of people up", "Good news first").
- **Guide, don't order.** No "you must", "you should", "one must", "ensure", "make sure", "it is advisable/essential", and no sentences opening with "Do not" or "Never". Explain the reason and offer the step: "Germany gives you 14 days to register your address, so it helps to book the appointment before you fly" rather than "You must register within 14 days."
- **Legal requirements stay clear, said kindly.** Say who requires it and what happens: "The law asks you to…", "The office won't issue the permit until…", "You'll need…".
- **Plain words over formal ones.** Explain a term the first time in everyday language, then use it. Cite the law in the link or in brackets, not as the subject of the sentence ("Germany lets you apply after you arrive ([section 41 AufenthV](…))", not "Section 41 AufenthV provides that…").
- **Encouraging, not salesy.** No hype, no exclamation marks in runs, no fake cheer; reassurance comes from clear facts and next steps.
- Still general information, never personal advice: "many people in your position…", "it's worth asking an adviser if…" (not "you should do X").
