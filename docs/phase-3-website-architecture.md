# PlanToRelocate — Phase 3: Website Architecture

**Status:** Draft for approval · 21 December 2026
**Builds on:** Phase 1 (Option 1 beachhead), Phase 2 (brand; Next.js + Postgres + `/admin` on Railway, Miro Fertility patterns)
**Companion file:** [`architecture/schema.prisma`](architecture/schema.prisma), the draft data model (not wired up yet)

---

## 1. Architecture principles

1. **One topic, one URL.** Every primary keyword is assigned to exactly one page, and the admin enforces it (§9). This prevents keyword cannibalisation by design.
2. **Launch small, grow by evidence.** Sections appear in navigation only once they have enough real content (§2.3). No empty hubs.
3. **Data pages are generated from the dataset; articles are written by people.** City and country pages pull figures from the sourced cost dataset, so a figure is updated in one place and every page shows the same number.
4. **Index only what is unique.** Tool outputs, filters, search results and unapproved comparison pairs are `noindex` (§7). This is protection against the scaled-content policy.
5. **Stable URLs.** Lowercase, hyphenated, trailing slash, no dates, no IDs. Any URL change creates a 301 automatically (§9.6).

---

## 2. Site map and URL structure

### 2.1 Full URL scheme

```
/                                         Homepage
/where-to-live/                           Pillar hub     ─┐
/cost-of-living/                          Pillar hub      │ Pillar hubs list the pillar's
/relocation/                              Pillar hub      │ articles, data pages and tools.
/housing/                                 Pillar hub      │ Articles live under their
/career/                                  Pillar hub      │ primary pillar:
/money/                                   Pillar hub      │   /{pillar}/{article-slug}/
/education/                               Pillar hub      │
/lifestyle/                               Pillar hub     ─┘
/{pillar}/{article-slug}/                 Article

/countries/                               Country index (filterable)
/countries/{country}/                     Country guide (hub)
/countries/{country}/cost-of-living/      Country cost-of-living data page

/cities/                                  City index (filterable)
/cities/{city}/                           City guide (hub)
/cities/{city}/cost-of-living/            City cost-of-living data page
/cities/{city}/rent/                      City rent & housing data page   (wave 2)
/cities/{city}/salaries/                  City salary & affordability page (wave 2)

/compare/                                 Comparison hub
/compare/{city-a}-vs-{city-b}/            Editorial city comparison (approved pairs only)
/compare/{country-a}-vs-{country-b}/      Editorial country comparison (approved pairs only)

/tools/                                   Tools hub
/tools/{tool-slug}/                       Each calculator

/authors/                                 Team page
/authors/{author-slug}/                   Author profile

/about/  /contact/  /methodology/  /editorial-policy/  /fact-checking-policy/
/corrections/  /privacy-policy/  /cookie-policy/  /terms/  /disclaimer/

/search/?q=                               Site search (noindex)
/admin/...                                Backend admin (auth, noindex, blocked in robots.txt)
```

**Slug rules**
- Countries use the full English short name: `united-kingdom`, `united-arab-emirates`, `netherlands`.
- Cities use the plain name: `london`, `dubai`. Where a name clashes, add the region: `london-ontario`, `perth-scotland`. The first-launched city keeps the plain slug.
- Comparison slugs have **one canonical order**, chosen by search demand (validated in Phase 4). The reverse order 301-redirects (`/compare/dubai-vs-london/` → `/compare/london-vs-dubai/`).
- Article slugs: 3–6 meaningful words, no stop-words or years (`cost-of-living-in-dubai-for-families`, not `the-cost-of-living-in-dubai-2027`). The year goes in the title and "last updated" date, never the URL.

**Why cities are not nested under countries** (`/cities/london/`, not `/countries/united-kingdom/london/`): shorter URLs, simpler slugs, and a city never has to move if country grouping changes. The breadcrumb still shows the country (§4).

### 2.2 How the brief's URL list maps
`/where-to-live/` `/cost-of-living/` `/relocation/` `/career/` `/housing/` `/money/` `/education/` `/lifestyle/` `/countries/` `/cities/` `/compare/` `/tools/`: all kept exactly as proposed in the brief.

### 2.3 Launch inventory (Option 1 beachhead)

| Type | At launch | Notes |
|---|---|---|
| Active pillar hubs | **Cost of living, Housing, Relocation** (+ Where to live once ≥ 8 articles) | Career, Money, Education, Lifestyle exist in the system but stay unpublished and out of the menu until each has **≥ 8 published articles** |
| Countries | **8**: United Kingdom, United Arab Emirates, Canada, Australia, Ireland, Netherlands, Singapore, Portugal | United States as an *origin* market (articles such as "moving from the US to…"); US city pages are not in wave 1 |
| Cities | **12**: London, Manchester, Dubai, Abu Dhabi, Toronto, Vancouver, Sydney, Melbourne, Dublin, Amsterdam, Singapore, Lisbon | Each gets a guide and a cost-of-living data page = **24 pages** |
| Comparisons | **6–10 editorial pairs**, chosen from Phase 4 keyword data | e.g., likely candidates: London vs Dubai, Toronto vs Vancouver, Sydney vs Melbourne, London vs Dublin |
| Tools | **3**: Salary & Living-Expense Calculator, City vs City Comparison, Relocation Budget Planner | Others follow in Phase 6 waves |
| Articles | **40–60** before the AdSense application | From the Phase 4 roadmap, wave 1 |
| Trust pages | **10** (listed in §2.1) | All live before launch |

Singapore is both a country and a city. It gets **one** city guide (`/cities/singapore/`). `/countries/singapore/` is a short country hub that links to it, without duplicating its figures (canonical data lives on the city page).

---

## 3. Navigation

### 3.1 Desktop header (sticky, 64 px)
```
[PlanToRelocate wordmark]   Where to live ▾   Cost of living ▾   Relocation ▾   Housing ▾   Destinations ▾   Tools ▾        [🔍]   [Compare cities]
```
- Only **published** sections appear (§2.3). At launch: Cost of living, Relocation, Housing, Destinations, Tools.
- **[Compare cities]** is the single orange primary button.
- Search opens a full-width overlay with instant results (§5).

### 3.2 Dropdown (mega-menu) content

| Menu | Column 1 | Column 2 | Column 3 (featured) |
|---|---|---|---|
| **Cost of living** | Cost of living by city (12 links) | Guides: monthly budgets, salaries, rent, hidden costs | Tool card: Salary & Living-Expense Calculator |
| **Relocation** | Planning: checklist, timeline, budget, moving costs | Moving with: children, pets, for work, for retirement | Tool card: Relocation Budget Planner |
| **Housing** | Rent by city · Renting abroad · Rent vs buy | Finding accommodation abroad | Featured article |
| **Destinations** | Countries (8), grouped by region | Cities (12), grouped by region | Popular comparisons (top 4) |
| **Tools** | All live tools with one-line descriptions | — | "How our data works" → /methodology/ |

Menu content is **managed in the admin** (Navigation module, §9), not hard-coded, so new cities and sections appear without a code deploy.

### 3.3 Mobile
- 56 px header: wordmark · search icon · menu icon.
- Menu opens a full-height drawer with accordion sections (same content as desktop), then "Compare cities" as a full-width orange button at the bottom.
- No sticky bottom bars (they compete with anchor ads and hurt the reading experience).

### 3.4 Footer (navy, reversed wordmark)
```
PlanToRelocate (reversed) · Your World. Your Next Move. · one-line mission

Destinations        Cost of living       Tools                  Company
Top 6 cities        By city              All tools (3+)         About us
All countries       Monthly budgets      Methodology            Editorial policy
All cities          Salaries & rent                             Fact-checking policy
Compare                                                         Corrections
                                                                Contact

© 2026 PlanToRelocate · Privacy · Cookies · Terms · Disclaimer · Cookie settings
"General information only. Not financial, tax, legal or immigration advice."
```

---

## 4. Breadcrumbs

Shown on every page except the homepage, above the H1. Also output as `BreadcrumbList` JSON-LD.

| Page | Breadcrumb |
|---|---|
| Article | Home › Cost of living › *Article title* |
| City guide | Home › Destinations › United Kingdom › London |
| City data page | Home › Destinations › United Kingdom › London › Cost of living |
| Country guide | Home › Destinations › United Arab Emirates |
| Comparison | Home › Compare › London vs Dubai |
| Tool | Home › Tools › *Tool name* |

"Destinations" links to `/countries/`. The country crumb links to its country guide.

---

## 5. Search

- **Engine:** Postgres full-text search (`tsvector` with weights: title A, summary B, body C) plus trigram matching for typos (`pg_trgm`). It's built into Railway Postgres and is plenty for up to a few thousand documents. If needed later, move to a hosted search service.
- **What's searchable:** articles, cities, countries, comparisons, tools. Results are grouped by type, so a search for "dubai" shows the city first, then articles.
- **Instant results** in the header overlay (debounced, top 6); full page at `/search/?q=` (`noindex, follow`).
- **Zero-result queries are logged** (anonymised) to the admin Dashboard. They're a free content-gap signal.

---

## 6. Internal linking system

### 6.1 Rules (enforced in the editor as checks, not just guidelines)

| From | Must link to |
|---|---|
| Every article | Its pillar hub (breadcrumb) + **≥ 3 contextual links** to related articles/data pages + **≥ 1 tool** where relevant |
| City guide | Its cost-of-living data page, its country guide, 2–4 approved comparisons, relevant tools pre-filled for that city |
| City data page | Its city guide, Salary Calculator pre-filled (`?city=london`), the methodology page, the related comparisons |
| Country guide | All its city guides, country cost page, official government sources (outbound) |
| Comparison | Both city guides and data pages, the comparison tool pre-filled with the pair |
| Tool | Methodology, the data pages it draws from, 3 explainer articles |
| Pillar hub | Every published article in the pillar (paginated, 24 per page) |

### 6.2 Editor support
- **Link suggestions:** while editing, the admin suggests internal links by matching phrases in the draft against other pages' primary keywords and entity names (city/country names).
- **Orphan report:** the dashboard lists any published page with fewer than 2 internal links pointing *to* it.
- **Broken-link check** runs on publish and nightly.

### 6.3 Related content (bottom of articles and city pages)
A 3-card "Keep planning" block, ranked by:
1. Editor-pinned items (override)
2. Same city/country entity
3. Same pillar
4. Shared tags

Excludes the current page and anything already linked above the fold.

### 6.4 Entity linking
Articles are tagged with **cities** and **countries** in the admin (not free-text tags). This drives the "Latest about London" lists on city guides, related content, and filters. Free-text tags exist only for themes (e.g., `families`, `retirement`, `remote-work`).

---

## 7. Indexation and canonical rules

| Page type | Index? | Canonical | In sitemap |
|---|---|---|---|
| Homepage, pillar hubs, articles, city/country guides, city/country data pages, tools, trust pages, author pages | ✅ index | Self | ✅ |
| Editorial comparisons (approved pairs) | ✅ index | Self | ✅ |
| Comparison tool results (`/tools/city-comparison/?a=…&b=…`) | ❌ noindex, follow | The tool page | ❌ |
| Reverse-order comparison URL | 301 → canonical pair | — | ❌ |
| Filtered/sorted index pages (`/cities/?region=europe`) | ❌ noindex, follow | Unfiltered index | ❌ |
| Paginated hubs (`?page=2`) | ✅ index | Self (no rel=prev/next; Google ignores it) | ❌ (page 1 only) |
| Search results | ❌ noindex, follow | — | ❌ |
| Unpublished pillars / drafts / preview | 404 for the public; preview behind admin auth | — | ❌ |
| `/admin/*`, `/api/*` | Blocked in `robots.txt` + auth | — | ❌ |

**Sitemaps:** `/sitemap.xml` index → `sitemap-articles.xml`, `sitemap-destinations.xml`, `sitemap-compare.xml`, `sitemap-tools.xml`, `sitemap-pages.xml`. `lastmod` is the real "last substantive update" date from the admin, not every save. **IndexNow** pings Bing/Yandex on publish (same as Miro).

**International targeting:** one English site, no hreflang at launch (§6.1 of Phase 2). Currency and units are **display preferences** (a cookie plus a toggle), not separate URLs, so there are no duplicate pages per currency.

---

## 8. Page templates

Every template includes: breadcrumb, H1, "Last updated / Reviewed by" line, author box, sources box, disclaimer where relevant, related content, and defined ad slots (detailed in Phase 7). Cards stack one per row on phones.

| # | Template | Key blocks (top → bottom) | Structured data |
|---|---|---|---|
| T1 | **Homepage** | Hero ("Where should you live next?") + city search · Compare cities CTA · Featured tools (3) · Popular cities (12 cards) · Popular comparisons · Latest guides · "How we research" trust strip | `Organization`, `WebSite` |
| T2 | **Pillar hub** | Intro (150–300 words, original) · Start-here guides (editor-picked) · Data pages in this pillar · Tool card · All articles (paginated) | `CollectionPage`, `BreadcrumbList` |
| T3 | **Article** | Title · summary box ("Key takeaways", 3–5 bullets) · table of contents (> 1,200 words) · body · inline data tables/charts from the dataset · tool embed (optional) · FAQs (optional) · sources · author/reviewer box · related | `Article`, `BreadcrumbList`, `Person` (author) |
| T4 | **Country guide** | Country snapshot (currency, languages, cities covered, official links) · editorial overview · cities grid · cost overview from data · living considerations · official immigration links (summary only, per Phase 1 §5.3) · latest articles | `Article`, `BreadcrumbList` |
| T5 | **City guide** | City snapshot (country, currency, time zone, data date) · editorial "Living in {city}": neighbourhoods, transport, climate, pros/cons · cost summary (top 6 figures + link) · "Can you afford it?" calculator pre-filled · comparisons · latest articles | `Article`, `BreadcrumbList` |
| T6 | **City / country data page** | Data table by category (housing, transport, groceries, utilities, childcare, healthcare), each figure with source badge (Official/Estimate), reference date and source link · household budget examples (single / couple / family of 4) · currency toggle · methodology note · change log ("Updated rent figures, Dec 2026") | `Dataset`, `BreadcrumbList` |
| T7 | **Comparison** | Verdict summary (who each city suits) · side-by-side table from the dataset · salary-equivalence ("To keep your lifestyle, you'd need…") · editorial sections (cost, housing, lifestyle, career) · tool pre-filled | `Article`, `BreadcrumbList` |
| T8 | **Tool** | Short intro · calculator (inputs → results) · "How this is calculated" (assumptions, formula, data dates) · sources · explainer links · FAQs | `WebApplication`, `BreadcrumbList` |
| T9 | **Index (countries/cities)** | Filter bar (region, currency, cost band*) · cards grid · map (wave 2) | `CollectionPage` |
| T10 | **Author** | Photo, bio, credentials, areas of expertise, articles list, contact/social | `ProfilePage` + `Person` |
| T11 | **Trust/legal page** | Plain long-form, no ads on Editorial/Fact-checking/Corrections/Privacy/Terms | `WebPage` |

*Cost band = a relative band computed from the dataset, labelled with its data date and method.

**Notes on structured data (current Google behaviour):**
- `FAQPage` rich results have been limited to authoritative government and health sites since 2023. We can still use FAQ sections for readers, but shouldn't expect FAQ rich results.
- The sitelinks search box was retired by Google in late 2024, so there's no `SearchAction` markup.
- `Dataset` markup makes our data pages eligible for **Google Dataset Search**, a small but real differentiator.

---

## 9. Backend admin specification (`/admin`)

### 9.1 Roles

| Role | Can |
|---|---|
| `ADMIN` | Everything: users, settings, ads, navigation, redirects, publishing |
| `EDITOR` | Create/edit all content and data, move items through review, publish |
| `WRITER` | Create/edit own drafts, submit for review; cannot publish or edit the dataset |
| `FACT_CHECKER` | Review content and data, approve or return with comments |

Auth: NextAuth v5 (Google sign-in + email/password), JWT carries role, and middleware guards `/admin` (the same pattern as Miro Fertility). 2FA for ADMIN is recommended.

### 9.2 Content workflow
```
DRAFT → IN_REVIEW → FACT_CHECKED → PUBLISHED
           ↑  returned with comments ↓
                        PUBLISHED → (review date reached) → NEEDS_REVIEW → back to IN_REVIEW
```
- A page can't be published without: primary keyword (unique), meta title (≤ 60 chars), meta description (≤ 155 chars), ≥ 1 source, author, reviewer, featured-image alt text, and ≥ 3 internal links.
- **Review dates:** every page has `reviewBy`. Defaults are 6 months for articles, 3 months for data pages, and 1 month for any page with immigration content. When the date passes, the page appears in the dashboard queue.
- **Substantive update vs minor edit:** an editor ticks "substantive update", which changes the public "Last updated" date and sitemap `lastmod`. A typo fix doesn't.

### 9.3 Modules

| Module | Purpose | Key screens |
|---|---|---|
| **Dashboard** | Today's work | Review queue, overdue reviews, stale data (> reference-date threshold), orphan pages, broken links, zero-result searches, top pages (from GA4 API, later) |
| **Articles** | All editorial content | List (filter by pillar/status/author/entity), Markdown editor with live preview, SEO panel, sources, FAQs, link suggestions, revision history |
| **Destinations** | Countries & cities | Structured fields (snapshot facts, editorial sections, official links, hero image), publish toggle |
| **Cost dataset** | Single source of truth for figures | Table per city/category, CSV import with validation, per-figure source/date/type, change log, "stale" flags |
| **Comparisons** | Approved editorial pairs | Pick two entities, canonical order, editorial sections |
| **Tools** | Calculator configuration | Assumptions and defaults per tool and city (e.g., household profiles), versioned, with "effective from" date |
| **Exchange rates** | Rates used site-wide | Rate, date, source; one rate set per day/week; tools show the rate date |
| **Authors & team** | E-E-A-T | Profiles, credentials, photos; links to users |
| **Navigation** | Header/footer menus | Drag-and-drop menu items and featured cards |
| **SEO & redirects** | Technical SEO | Keyword ownership register (primary keyword → URL), redirect manager (auto-301 on slug change), noindex overrides |
| **Ads** | AdSense control | Global on/off, per-template slot toggles, per-page "no ads" flag, ad-free page types (trust pages) |
| **Media** | Images | Upload (stored in S3-compatible storage, e.g., Cloudflare R2), alt text, credit, licence, auto WebP/AVIF sizes |
| **Users** | Team access | Invite, role, deactivate |
| **Audit log** | Accountability | Who changed what and when (content, data, settings) |

### 9.4 Cost dataset design
Each figure is one row:

| Field | Example |
|---|---|
| City | London |
| Category / item | Housing / Rent: 1-bed apartment, city centre, monthly |
| Value, currency, unit | 0000, GBP, per month *(placeholder, not a real figure)* |
| Source type | `OFFICIAL` · `THIRD_PARTY` · `OWN_RESEARCH` |
| Source name, URL, licence | e.g., the national statistics office series name and link |
| Reference period | e.g., "Q3 2026" or a specific month |
| Retrieved on | date |
| Notes / method | free text |
| Status | `DRAFT` / `VERIFIED` (verified by fact-checker) |

Only `VERIFIED` figures appear on the public site. A city's data page shows a figure as "not available" instead of guessing.

### 9.5 Rendering and caching
- Public pages are **statically generated / ISR** in Next.js. On publish, the admin calls `revalidatePath` for the page and its hubs, then purges the matching Cloudflare cache URLs through the Cloudflare API.
- Cloudflare caches HTML for anonymous users (cache rule bypasses `/admin`, `/api`, and requests with a session cookie).
- Tools calculate in the browser from a small JSON payload (the city's verified figures and assumptions), so calculations are instant and add no server load.

### 9.6 Redirects
Changing a slug, or a pillar for an article, automatically creates a 301 from the old URL. Redirects are served by Next.js middleware from a cached table. The admin warns about chains and loops.

---

## 10. Currency, units and localisation
- **Default display currency = the local currency** of the city/country page (GBP for London, AED for Dubai…).
- **Currency toggle:** USD, GBP, EUR, CAD, AUD, AED, SGD and INR, converted with the admin's rate set, always labelled "≈" with the rate date.
- **Units:** metric by default, with a toggle to imperial (sq ft, miles) for US/UK readers where relevant (e.g., apartment size).
- **Language:** British English site-wide (Phase 2 §5); no translations in year 1.
- **Numbers and dates:** locale formatting via `Intl.NumberFormat` / `Intl.DateTimeFormat`.

---

## 11. Technical foundations (from the Miro Fertility stack)

| Concern | Choice |
|---|---|
| Framework | Next.js 16 App Router, TypeScript, `trailingSlash: true` |
| Styling | Tailwind CSS 4, design tokens from Phase 2, lucide icons |
| Data | Railway Postgres + Prisma 7 (draft schema: [`architecture/schema.prisma`](architecture/schema.prisma)) |
| Auth | NextAuth v5, role in JWT, middleware guard |
| Media | Cloudflare R2 (S3 API) + Next.js image optimisation, or Cloudflare Images |
| Hosting | Railway (`railway.json` with `/api/health` check, pre-deploy migrations), Cloudflare in front |
| SEO plumbing | `sitemap.ts` (split), `robots.ts`, RSS, `llms.txt`, `ads.txt`, IndexNow, JSON-LD helpers |
| Analytics | GA4 + Search Console (Phase 7); Consent Mode v2 with cookie banner (needed for EEA/UK visitors) |
| Testing | Vitest (unit: calculators must have tests for every formula), Playwright (E2E: key templates) |
| Email | Contact address everywhere: **myplantorelocate@gmail.com** (site setting `contactEmail`). Transactional mail (admin invites, password resets) via Resend from `no-reply@plantorelocate.com` with reply-to the Gmail address |

Repo layout to follow when we build (Phase 5/6):
```
src/app/(site)/...        public routes per §2.1
src/app/(admin)/admin/... admin modules per §9.3
src/app/api/...           admin APIs, revalidation, search
src/lib/data/             dataset queries, currency conversion
src/lib/tools/            pure calculator functions (unit-tested)
src/lib/seo/              JSON-LD builders, metadata helpers
src/components/           UI per Phase 2 design system
prisma/schema.prisma
```

---

## 12. Risks in this phase

| Risk | Mitigation |
|---|---|
| Building the admin takes time away from content | Build in two steps: **v1** (Articles, Destinations, Dataset, Users, Redirects, Media) before launch; **v2** (Navigation editor, Ads module, link suggestions, dashboards) in months 4–6 |
| City guide vs data page cannibalise each other | Guide targets "living in {city}" / "moving to {city}"; data page targets "cost of living in {city}". Enforced by the keyword register |
| Data page with too few verified figures looks thin | Don't publish a data page until ≥ 15 verified figures across ≥ 5 categories |
| Comparison pages multiply | Editorial pairs require admin approval and a keyword-register entry; everything else stays in the noindex tool |

---

## 13. Decisions requested before Phase 4 (keyword research & 100-article roadmap)

1. Approve the **URL scheme** (§2.1), including flat `/cities/{city}/` and the two-page model per city (guide + cost-of-living data page).
2. Approve the **launch inventory**: 8 countries, 12 cities, 3 active pillars, 3 tools, 40–60 articles (§2.3).
3. Approve **navigation and footer** (§3).
4. Approve the **indexation rules** (§7).
5. Approve the **admin scope**, roles and workflow, with the v1/v2 split (§9, §12).
6. Approve the **draft data model** (`architecture/schema.prisma`).

Phase 4 needs the keyword exports from the Phase 1 validation sprint (Keyword Planner, Trends, SERP audit). If those aren't ready, I can build the 100-article roadmap with demand marked "to be validated" and prioritise after the data arrives.
