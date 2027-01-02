# News stories: daily brief (owner decision, December 30, 2026)

News stories are short, dated articles about official changes that affect people moving abroad: visa rules and
fees, work permit and residency changes, tax changes for newcomers, and official cost-of-living changes (rent caps,
transit fares, benefit rates). They are written to be found while people are searching for the change, in Google
Search, Top stories and Discover.

Everything in `writing-spec.md` still applies (research rules, warm voice, American English, no invented facts, no
individual advice, never mention AI) except where this brief says otherwise.

## 1. Find what people are searching for today

1. Google Trends "Trending now" feeds, last 24 hours: `https://trends.google.com/trending/rss?geo=US`, then `geo=GB`,
   `CA`, `AU`, `IE`, `AE`, `SG`, `IN`. Keep any trending search about visas, immigration, work permits, green cards,
   citizenship, residency, relocation, moving abroad, cost of living, rent, tax for expats, or a named program
   (H-1B, ESTA, Express Entry, Skilled Worker, Golden Visa, D7, Blue Card, EP, and so on).
2. Official newsrooms (also the source of truth for step 3):
   - USA: uscis.gov/newsroom, travel.state.gov (visa news), dhs.gov/news, federalregister.gov (immigration rules)
   - UK: gov.uk/search/news-and-communications (Home Office, HMRC)
   - Canada: canada.ca/en/immigration-refugees-citizenship/news
   - Australia: immi.homeaffairs.gov.au/news-media
   - Ireland: irishimmigration.ie (news), enterprise.gov.ie (employment permits)
   - UAE: icp.gov.ae, u.ae (news), mohre.gov.ae
   - Singapore: mom.gov.sg/newsroom, ica.gov.sg/news-and-publications
   - Netherlands: ind.nl/en/news. Portugal: aima.gov.pt. Germany: make-it-in-germany.com/en/news, bamf.de
   - EU: home-affairs.ec.europa.eu (news), ETIAS and EES official pages
3. Pick 3 stories a day (owner decision, January 2, 2027; it was 5), in this order of priority:
   - an official change announced or taking effect in the last 72 hours that a trending search matches;
   - an official change announced in the last 72 hours in the markets above (USA first, then UK, Canada, Australia,
     Europe, the Middle East, Singapore);
   - a change taking effect in the next 14 days that people are searching for.
   Skip anything with no official source, rumours, proposals that aren't announced policy, politics and opinion,
   and anything already covered: check `src/content/news/` for the same change.
4. **Nothing controversial or legally difficult (owner rule, December 30, 2026).** Choose practical, easy-to-follow
   changes a mover can act on: visa lengths and fees, new or simpler routes, application and processing changes,
   digital services (eVisas, ETIAS, online accounts), travel entry rules, cost-of-living and benefit rates.
   Leave out: enforcement, penalties, fines, detention, deportation, bans, travel restrictions on nationalities,
   court cases and lawsuits, executive orders, asylum and refugee policy, elections and political disputes, and
   anything that needs legal or financial interpretation to explain (investor programs, complex tax rules,
   inadmissibility). When in doubt, leave it out.
   To reach 3, look across all the markets above and the full 14-day window, and cover different countries and
   topics (a visa change, a fee or salary change, a cost-of-living or tax change, a new digital service). If fewer
   than 3 genuinely qualify, write fewer and say why: a weak or unverified story is never worth publishing.

## 2. Verify

- Open the official announcement and the official rule, fee or program page it changes. Both go in `sources` as
  `OFFICIAL`. A third source can be another official page or a reputable outlet (`THIRD_PARTY`).
- Every figure, date and rule in the story comes from a page you opened, with the date it was announced and the date
  it takes effect. If the official page doesn't say something, leave it out or say it hasn't been announced yet.
- Note in `factCheckNotes` the claims an editor should re-check before publishing (fees, dates, who is affected).

## 3. Write

- **500–900 words.** Open with what changed, for whom, and when, in two or three sentences, with the year. Then
  `##` sections such as who it affects, what it costs or what changes, key dates, and what people in the middle of a
  move can do now. At least three `##` sections; headings specific to this story.
- **Title**: plain and specific, the change and who it affects, up to about 100 characters. No clickbait, no
  "Breaking", no questions as titles. Example: "USCIS raises the H-1B registration fee to $250 from March 2027".
- **Primary keyword**: the trending search or the plainest phrase people search for this change; use it in the
  title or meta title and in the opening paragraph.
- **Internal links (3 or more)**: the matching country journey stage, related guides and tools (same allowed paths as
  guides, plus `/news/`). This is how news readers find the evergreen guides.
- Warm, calm and factual: what changed, why it matters, what's still unknown. Immigration stories end with the
  standard line: *Rules change often. Check the official page before you apply; this is general information, not
  immigration advice.* and set `hasImmigrationInfo: true`.
- 2 to 4 FAQs that people search for about the change. 3 to 5 key takeaways in `summary`.

## 4. File format

`src/content/news/{newsDate}-{slug}.json`:

```json
{
  "newsDate": "2026-12-30",              // the day of the announcement (UTC)
  "pillar": "RELOCATION",                // the closest section: RELOCATION, CAREER, MONEY, HOUSING, COST_OF_LIVING, EDUCATION, LIFESTYLE, WHERE_TO_LIVE
  "slug": "uscis-h1b-registration-fee-2027",
  "title": "…",
  "primaryKeyword": "…",
  "secondaryKeywords": ["…", "…"],
  "metaTitle": "…",                      // up to 60 characters
  "metaDescription": "…",                // 110–155 characters
  "summary": "- …\n- …\n- …",
  "body": "…",                           // Markdown, 500–900 words, no H1
  "faqs": [{ "q": "…", "a": "…" }],
  "sources": [{ "title": "…", "publisher": "…", "url": "https://…", "sourceType": "OFFICIAL", "accessedOn": "2026-12-30" }],
  "hasImmigrationInfo": true,
  "trend": { "query": "h1b fee", "geo": "US", "seenOn": "2026-12-30" },
  "factCheckNotes": ["…"]
}
```

Run `node scripts/check-news.mjs` and fix everything it reports. On deploy each file becomes a **draft** flagged as
news in admin (top of the publish queue). The owner adds a photo and publishes; nothing is published automatically.
