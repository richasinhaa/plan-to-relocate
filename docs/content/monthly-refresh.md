# Monthly figure refresh

Run in the first week of each month (scheduled). Goal: every figure whose `nextCheck` has passed, or falls within
the next 14 days, is re-checked against its official source; anything that changed is corrected everywhere.
Follow `docs/content/writing-spec.md` (research rules, verification pass, "Keeping figures current").

## Steps

1. **List what is due.** From `src/content/figures/*.json`, collect every figure with `nextCheck` on or before
   today + 14 days, grouped by article. Note the total.
2. **Re-check each figure** against its `sourceUrl` (or the current official page if the source moved).
   Record for each: unchanged / changed (new value, new as-of date, source) / could not confirm (why).
   Official sources only for the final value; never estimate.
3. **Independent verification.** A separate checker (not the one who did step 2) confirms every changed value and
   every "unchanged" verdict on figures with money amounts, against the official source. Disagreements are
   resolved by re-reading the source; if still unclear, the figure is "could not confirm".
4. **Apply changes.**
   - Article JSON (`src/content/articles/<n>-<slug>.json`): edit the sentence; update the source's `accessedOn`;
     add a new source if the figure now comes from a different official page; set `factCheck.checkedOn`.
   - Published articles also need `src/content/updates/<YYYY-MM>-<n>-<slug>.json` with the exact
     `{ "from", "to" }` sentence replacements (as they read in the PUBLISHED text, which is the article JSON unless
     the owner edited it) plus any `addSources`. On the next deploy they are applied once, saved as a revision,
     and skipped if the owner has edited that sentence (the figure then stays due on the dashboard; tell the owner).
   - Never change meaning beyond the figure; keep American English and the article's voice.
5. **Move the register on.** For every checked figure: update `quote` (if the sentence changed), `value`, `asOf`,
   `sourceUrl`, and set the next `nextCheck` by the cadence rules (SCHEDULED: after the next known change;
   IRREGULAR: +1 month immigration / +3 months other; MARKET: +3 months; STABLE: +12 months).
   "Could not confirm" figures: leave the text, set `nextCheck` to the next refresh and list them for the owner.
6. **Check:** `node scripts/check-figures.mjs`, `node scripts/check-articles.mjs`, `npx tsc --noEmit`.
7. **Commit and push** to the working branch with a message listing changed figures per article.
8. **Report to the owner** in plain words: how many figures were due, how many changed (article, old → new),
   how many could not be confirmed, any skipped updates, and that a deploy is needed for changes to go live.
   Ask before doing anything beyond this procedure.

## City comparison pages (src/content/comparisons/*.json)

Each file's `factCheckNotes` lists its time-limited wording and the next data releases. On each run:

1. Read every file's `factCheckNotes` and update any sentence whose date has passed or whose source has published newer data (tax years, rent indexes, unemployment releases, fares, permit salary floors). Keep figures that also appear in `src/content/costs/` identical to the PASS entries there.
2. After editing, re-verify the changed figures against their source pages, update `factCheck.checkedOn`, and run `node scripts/check-comparisons.mjs`.
3. A comparison that has been saved in Admin is never overwritten by the file: for those, make the same change in Admin → Comparisons.

Due in January 2027: Melbourne half-price fares end January 1 (sydney-vs-melbourne); Singapore Employment Pass floor rises to S$6,000 on January 1 (dubai-vs-singapore); US 2027 tax figures and New York PFL 2027 (new-york-vs-london, new-york-vs-toronto, san-francisco-vs-seattle, seattle-vs-vancouver); Ontario 2027 rent guideline and BC 2027 limit now in force (new-york-vs-toronto, seattle-vs-vancouver); Labour Force Survey and BLS releases (all US/Canada pages).
