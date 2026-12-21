# PlanToRelocate — Phase 1: Business Concept & Market Validation

**Brand:** PlanToRelocate · plantorelocate.com · *Your World. Your Next Move.*
**Document status:** Phase 1 draft for approval · Prepared 21 December 2026
**Scope of this phase:** Validate the concept, check the revenue maths, map the competitive field, name the risks, and propose a focused launch strategy. No articles or code yet. Those come after approval.

> **How to read the figures in this document.** Every number is one of three kinds:
> **[Sourced]**, with a cited public source. **[Calculated]**, arithmetic from stated inputs. **[Assumption]**, a placeholder for you to replace with real data.
> No search volumes, CPCs, difficulty scores, competitor traffic or competitor revenue are given, because I have no verified source for them. Section 7 sets out how to collect them.

---

## 1. Executive summary

**Verdict: viable, but only as a narrower, data-led site at first. The brief as written is too broad for a small team.**

1. **The demand is real and lasting.** People keep asking where to live, what it costs and whether they can afford to move. These questions are evergreen and tied to big life decisions.
2. **The revenue target is reachable, but the maths is tight.** ₹100,000 a month is about **US$1,087** at ₹92/US$ [Calculated]. At **200k–300k pageviews a month** (the month-24 target), you need a blended Page RPM of **US$3.62–5.43** [Calculated]. That only works if most of your traffic comes from high-value ad markets (US, UK, Canada, Australia, Western Europe, UAE, Singapore).
3. **The search landscape in 2026 is harder than the brief assumes.** Google's AI Overviews take a large share of clicks on simple informational queries. Simple pages such as "what is the cost of living in X" are the most exposed. The site must win on things a summary cannot replace: **working tools, original datasets with clear sources, and decision-grade comparisons.**
4. **The biggest strategic risk is the scope itself.** Eight pillars × 18 countries × many cities, built quickly, is exactly what Google's **scaled content abuse** policy targets. Thin pages would also drag down the whole domain. This is a YMYL topic (money, immigration, housing), so trust signals matter more than volume.
5. **Recommendation:** Launch with a **beachhead** of 3 clusters, about 12 cities and 2–3 tools, aimed at readers in high-value ad markets (Section 6). Expand only into clusters that Search Console shows are working.

**Approval requested:** see Section 9.

---

## 2. Revenue requirements (AdSense only)

### 2.1 Exchange rate used
- **₹92.00 = US$1.00 [Assumption, based on market data].** Recent sources put USD/INR near 92 in mid-December 2026 (one cites ~92.15 on 17 Dec 2026). The pair peaked near 96.8 in October 2026 [Sourced: InvestingCube; Pound Sterling Live]. Sensitivity at ₹88 and ₹96 is shown below.
- ₹100,000 ÷ 92 = **US$1,086.96 a month** [Calculated].

### 2.2 Pageviews needed for ₹100,000/month
Page RPM = estimated earnings per 1,000 pageviews (all ad units combined).

| Blended Page RPM | Pageviews needed @ ₹88 | **@ ₹92 (base)** | @ ₹96 |
|---|---|---|---|
| US$3 | 378,788 | **362,319** | 347,222 |
| US$5 | 227,273 | **217,391** | 208,333 |
| US$8 | 142,045 | **135,870** | 130,208 |
| US$10 | 113,636 | **108,696** | 104,167 |

[Calculated: pageviews = (₹100,000 ÷ rate ÷ RPM) × 1,000]

### 2.3 What the month-24 traffic target would earn

| Monthly pageviews | @ $3 RPM | @ $5 | @ $8 | @ $10 |
|---|---|---|---|---|
| 200,000 | ₹55,200 | ₹92,000 | ₹147,200 | ₹184,000 |
| 300,000 | ₹82,800 | ₹138,000 | ₹220,800 | ₹276,000 |

[Calculated at ₹92/US$. These are gross AdSense estimates before taxes, bank charges and the gap between estimated and finalised earnings.]

**Key insight:** RPM matters as much as traffic. At 300k pageviews you need about **$3.62** RPM. At 200k you need about **$5.43**. RPM is mostly driven by **where readers are located**, and that depends on content strategy. Content written for readers in India, Pakistan, the Philippines or Nigeria (for example, "moving from India to Canada") can draw large traffic. But it usually monetises at much lower RPMs than content read in the US or UK. That is a business choice, not an SEO detail.

### 2.4 Country traffic mix: how the model works
Blended RPM = Σ (share of pageviews from tier × RPM of tier).

The RPMs below are **hypothetical placeholders [Assumption]**. They only show how the mix moves the result. Replace them with your own AdSense "Countries" report once the site is live.

| Scenario | Tier 1 (US/UK/CA/AU) @ $8* | Tier 2 (EU/UAE/SG/NZ) @ $4* | Tier 3 (rest of world) @ $0.80* | Blended RPM | Pageviews for ₹1 lakh |
|---|---|---|---|---|---|
| A: Tier-1 focused | 55% | 20% | 25% | $5.40 | ~201k |
| B: Global/India-heavy | 25% | 15% | 60% | $3.08 | ~353k |
| C: Very Tier-1 heavy | 75% | 15% | 10% | $6.68 | ~163k |

*Hypothetical, not a forecast. Actual RPMs vary by season (Q4 is usually strongest, January usually weakest), niche, layout, viewability and advertiser demand.

### 2.5 AdSense facts that affect the model
- Since early 2024, AdSense for Content pays per impression (eCPM) rather than mainly per click. Revenue share is split into buy-side and sell-side; Google said overall publisher earnings would stay around 68% [Sourced: Google blog; Search Engine Land].
- **No guarantees:** none of the figures above are promised by Google or by this plan. AdSense approval, invalid-traffic deductions and policy compliance all affect real earnings.

---

## 3. Market opportunity

### 3.1 Why the demand lasts
- **Life events drive relocation questions:** job changes, family, retirement, affordability pressure, remote work. These repeat every year, so the queries are evergreen.
- **Affordability is a recurring news topic** in the UK, US, Canada and Australia (housing costs, rents, inflation). That creates steady demand for "where is cheaper / can I afford it" content.
- **Large expat hubs** (UAE, Singapore, Netherlands, Ireland, Australia, Canada) have high resident turnover. Each new arrival creates fresh demand for cost, housing and lifestyle information.
- **Remote and hybrid work** has made "where should I live" a real choice for more professionals than before.

*These are qualitative observations. Section 7 sets out how to measure them with Keyword Planner, Google Trends and SERP analysis before we commit.*

### 3.2 Who the reader is (initial personas)

| Persona | Typical location | Core question | Ad value* |
|---|---|---|---|
| Affordability mover | US, UK, CA, AU | "Where can I live better on my salary?" | High |
| Expat professional | UK/EU → UAE, SG, NL, IE, AU | "Is this job offer worth it after rent and costs?" | High |
| Retiree abroad | US, UK, CA | "Can my pension fund a life in Portugal or Spain?" | High |
| Family relocator | Tier-1 & Tier-2 | "Schools, childcare, safety, monthly budget?" | High |
| Remote worker | Global | "Best-value cities with good quality of life?" | Medium |
| Emerging-market mover | India, PK, PH, NG, etc. | "Moving to Canada/UK/Germany — how much do I need?" | Lower* |

*Directional, based on widely observed differences in advertiser demand by country. Must be validated with your own data. The last persona is valuable and worth serving later, but should not be the main traffic source while the ₹ target depends on RPM.

---

## 4. Competitive landscape

No traffic or revenue figures are given; I have no verified source for them. Positioning notes are based on each site's public product as generally known. **Every site should be re-checked by hand before Phase 4** (Section 7, Task 4).

### 4.1 Cost-of-living data and tools

| Competitor | What they are | Strengths | Gaps we can use |
|---|---|---|---|
| **Numbeo** | Large crowdsourced cost-of-living and quality-of-life database | Coverage, brand recognition, many backlinks | Crowdsourced and noisy. Limited explanation of methods per figure. Dated UX. Paid commercial licence/API, so we **cannot reuse its data** [Sourced: vendor comparison, unverified] |
| **Expatistan** | Crowdsourced city cost comparison | Simple city-vs-city comparisons | Thin editorial context; no "can I afford it" decision layer |
| **Livingcost.org** | Ad-supported cost estimates for many cities | Very broad city coverage | Template-driven pages; data is estimates, not official figures |
| **Nomad List** | Freemium remote-worker city rankings | Strong community and brand among nomads | Nomad-only audience; paywalled features; not about families or retirees |
| **New indie tools** (e.g., WhereNext, AffordWhere and similar) | Small cost-of-living tools, often on open data | Modern UX; some use World Bank price data | Shows the space is **crowded with lookalike tools**. Differentiation can't be "another calculator" |
| **Wise cost-of-living pages** | Fintech content hub | Very strong domain; trusted brand | Built to drive money transfers; little depth on decisions |
| **US-domestic calculators** (BestPlaces, SmartAsset, NerdWallet) | US city-to-city tools | Dominate US domestic queries | US-only; very hard to outrank head-on. **Avoid US-domestic head terms early** |

*Crowdsourced reliability: one relocation site's January 2026 test found crowdsourced tools 12–28% above official rent figures [Sourced: AffordWhere/WhereNext blog. Self-published, treat with caution]. This supports our angle of using official sources and showing them.*

### 4.2 Expat guides and community

| Competitor | Type | Strengths | Gaps |
|---|---|---|---|
| **InterNations** (+ annual *Expat Insider* survey) | Expat community, freemium | Large community; widely cited survey | Community-first; guides are not decision tools |
| **Expatica** | Expat guides (mainly Europe) | Long history, deep local guides | Ad- and partner-heavy; few interactive tools |
| **Expat Arrivals** | Country/city expat guides | Wide coverage | Static, broad guides; little cost modelling |
| **International Living** | Retire/live-abroad publisher | Strong in retiree niche (US) | Aspirational and promotional tone; sells subscriptions and events |
| **Global Citizen Solutions & visa consultancies** | Residency/citizenship firms | Rank for visa and golden-visa queries | Lead-generation intent; conflicts of interest |
| **Teleport** (Topia) | Formerly a popular city-ranking tool | — | Being retired by Topia [Sourced: Topia]. **Its old audience has no clear home** |

### 4.3 Non-traditional competitors (often the hardest)
- **Reddit and forums** (e.g., r/IWantOut, r/expats, city subreddits). Google has given them much more visibility since 2023–24. They answer "what is it really like" questions.
- **Government sites** (immigration departments, statistics offices). They rank for visa and official-data queries, and should.
- **AI answers** (Google AI Overviews, chat assistants). They answer simple factual questions without a click (Section 5.1).
- **Big publishers' rankings** (e.g., EIU Global Liveability, Mercer cost-of-living rankings, US News). They win "best cities/countries" head terms through brand authority.

### 4.4 Where PlanToRelocate can win
1. **Decision-grade, transparent data.** Every figure has a source, a date and a method note, and official data is visibly separated from estimates. Few competitors do this consistently.
2. **"Can I afford it?" personalisation.** Tools that start from *your* salary, household and lifestyle and give a net monthly outcome. Most sites show average prices; few answer the actual decision.
3. **Human experience layer.** Interviews with real people who have moved, and named local contributors. This adds information an AI summary can't produce and builds E-E-A-T.
4. **Premium, calm UX.** Most incumbents are dated, cluttered or ad-heavy. A clean editorial site with fewer, better-placed ads is a real difference.
5. **Honest editorial stance.** No consultancy lead-gen and no affiliate pressure (as you specified), so we can say "don't move" when the numbers say so.

---

## 5. Challenges to the brief's assumptions

### 5.1 AI Overviews have changed informational SEO
- The best causal evidence available, a randomised field experiment (Jan–Feb 2026), found AI Overviews **cut organic clicks by about 38%** on triggered queries. Zero-click searches rose from 54% to 72% [Sourced: Search Engine Journal].
- Ahrefs found a **58% lower CTR** for the top result when an AI Overview is present (Dec 2025 data, correlational) [Sourced: Ahrefs]. Pew found users clicked a result 8% of the time with an AI summary vs 15% without [Sourced: Pew via SEJ].
- **Implication:** pages like "average rent in Lisbon" or "is Dubai expensive" will lose most of their clicks. **What still earns clicks:** interactive tools, personalised calculations, deep comparisons, original data, first-hand experience and brand searches. The content strategy in Phase 4 must favour these formats.
- **Implication for revenue:** plan for traffic per article to be lower than older SEO benchmarks suggest. More of the growth must come from tools, return visits, newsletter subscribers and brand searches.

### 5.2 Programmatic country/city pages are a penalty risk
- Google's **scaled content abuse** policy (March 2024) covers mass-produced pages made mainly to rank, "whether it's AI, automation, or human beings" [Sourced: Google Search Central].
- "City A vs City B" for every pair of cities, or one template per country with swapped numbers, fits this pattern exactly.
- **Rule for us:** a page gets indexed only if it has unique, useful data and analysis. Comparison pages are generated **on demand by the tool** (noindex by default). A small number of high-demand pairs get proper editorial pages.

### 5.3 This is YMYL content, so trust comes before volume
- Money, housing, tax and immigration are "Your Money or Your Life" topics. They need named authors with relevant experience, an editorial and fact-checking policy, visible sources, review dates and disclaimers.
- **Visa and immigration content is high-maintenance and volatile.** Rules change often: Spain ended its golden-visa route in 2025, and Portugal has repeatedly changed residency and tax regimes. **Recommendation:** at launch, cover immigration only as summaries that link to official sources. No detailed visa guides until there is capacity to review them on a schedule.

### 5.4 "Global from day one" spreads authority too thin
- A new domain gains topical authority faster by going deep on a narrow set of topics than by covering 18 countries lightly.
- **Recommendation:** start with about 12 cities, 3 clusters and 2–3 tools (Section 6). Expand in waves, using Search Console data.

### 5.5 Data is the moat, and also the main cost
- **We cannot copy Numbeo, Expatistan or similar data** (licensing and copyright). The tools need our own dataset, built from:
  - Official price levels: World Bank ICP (PPPs and price level indexes; latest full cycle ICP 2021) [Sourced: World Bank]; OECD; Eurostat; national CPI series (BLS, ONS, StatCan, ABS, Destatis, INE, etc.).
  - Official rent data where it exists: e.g., ONS private rental prices (UK), Census/ACS (US), StatCan, ABS, Dubai Land Department / RERA rental data (UAE), Eurostat/national housing statistics.
  - **Clearly labelled estimates** where no official series exists (e.g., our own published price checks with date and method).
- **Licence check:** every dataset must allow commercial reuse with attribution (World Bank and most national statistics are typically open-licensed, but confirm each one).
- **Effort:** a dataset for about 12 cities with quarterly updates is achievable for a small team. 200 cities is not, at launch.

### 5.6 Timeline realism
- 200k–300k monthly pageviews by month 24 on a new domain in a YMYL niche, during the AI Overview shift, is an **ambitious goal**. It is possible, but a realistic plan should also show a slower case. Phase 8 will set milestone checkpoints (months 6, 12 and 18) with pivot triggers.
- **AdSense-only is fine to start.** Once traffic qualifies, consider testing a managed ad partner. These usually raise RPM, but have traffic thresholds and their own terms. Not part of this plan unless you approve it later.

---

## 6. Recommended positioning and beachhead

### 6.1 Positioning statement
> **PlanToRelocate is the relocation decision platform that turns official data into a clear answer to "Can I afford it, and will my life be better there?", with every number sourced and dated.**

This keeps the premium publication feel you want, and gives Google and readers a clear reason to choose us.

### 6.2 Beachhead options

| | **Option 1 (Recommended): "English-speaking movers → global hubs"** | Option 2: "Live abroad on a budget (retirees & remote workers)" | Option 3: "Global, all personas" (brief as written) |
|---|---|---|---|
| Primary readers | Professionals & families in UK, US, CA, AU, IE | US/UK/CA retirees & remote workers | Everyone |
| Destinations (≈12 cities) | London, Manchester, Dubai, Abu Dhabi, Toronto, Vancouver, Sydney, Melbourne, Dublin, Amsterdam, Singapore, Lisbon | Lisbon, Porto, Valencia, Málaga, Madrid, Barcelona, + others | 18 countries, many cities |
| First clusters | Cost of living & salary affordability; housing (rent); relocation planning & budgets | Cost of living abroad; retirement budgets; lifestyle | All 8 pillars |
| Likely ad value | High | High | Mixed (diluted) |
| Competition | Medium–high, but most competitors lack decision tools | High (International Living, expat blogs) and visa-heavy | Very high |
| Risk | Manageable | Visa/tax volatility | Scaled-content & thin-content risk |

**Why Option 1:** It matches the target ad markets, the job-offer and salary decision suits interactive tools, the cities have good official data, and the audience in expat hubs (UAE, Singapore) is large and changes often. Option 2 becomes the **second wave**, around months 7–12.

### 6.3 Proposed launch scope (Months 1–6, for later phases)
- **Clusters:** (1) Cost of living & salary affordability, (2) Rent & housing costs, (3) Relocation planning & budgets.
- **Tools first:** Salary & Living-Expense Calculator ("Is this offer worth it?"), City vs City Comparison (on-demand, noindex), Relocation Budget Planner.
- **Pages:** 12 city hubs, about 6 country hubs, and about 40–60 well-researched articles before AdSense application. The 100-article roadmap is still delivered in Phase 4, ordered in waves.
- **Trust pages from day one:** About, Editorial Policy, Fact-Checking Policy, Methodology & Data Sources, Corrections, Privacy, Terms, Contact.

---

## 7. Validation sprint (2–3 weeks, before Phase 2 sign-off)

I can't access Keyword Planner, Semrush or Ahrefs from here, and won't invent their numbers. These tasks need your accounts or a short tool subscription. I'll analyse whatever you export.

| # | Task | Tool | Output | Pass criterion |
|---|---|---|---|---|
| 1 | Seed keyword demand: about 150 seeds across the 12 cities (patterns: "cost of living in {city}", "{city} rent prices", "{salary} salary in {city} is it good", "moving to {city} from {UK/US}", "{city A} vs {city B} cost of living") | **Google Keyword Planner** (free with a Google Ads account), set to US, UK, CA, AU, UAE separately | CSV export | Clear demand across ≥8 of 12 cities in ≥2 target markets |
| 2 | Seasonality & trend | **Google Trends** (5-year, per market) | Notes/screenshots | Stable or rising; seasonality understood |
| 3 | SERP audit: 40 priority queries | Manual, incognito, per country (or a SERP tool) | Sheet: who ranks, AI Overview present?, tool present?, Reddit present?, content depth | ≥40% of queries where the top 10 has weak or dated pages *or* no real tool |
| 4 | Competitor re-check | Manual review of sites in Section 4 | Short notes per site | Confirms the gaps in §4.4 |
| 5 | Data feasibility | Check official rent & price sources for the 12 cities, and their licences | Source register (dataset, URL, licence, frequency, latest date) | Official or clearly sourced rent data for ≥10 of 12 cities; commercial reuse allowed |
| 6 | Brand checks | Trademark search (USPTO, UKIPO, EUIPO, IP India), social handles, domain status | Checklist | No conflicting mark; handles available or acceptable variants |

**Go / no-go:** if tasks 1, 3 and 5 pass, proceed with Option 1. If task 3 shows Option 1 is saturated, re-test Option 2 with the same method.

---

## 8. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| AI Overviews reduce informational clicks | High | High | Focus on tools, original data and experience content; build newsletter and brand searches |
| Google core/spam update hits the site | Medium | High | No scaled thin pages; noindex tool-generated combinations; strong E-E-A-T; quality over volume |
| AdSense rejection (thin/low-value content) | Medium | Medium | Apply only with a substantial original library, full trust pages and clean navigation |
| Low RPM from unintended geo mix | Medium | High | Choose topics with Tier-1 readers in mind; monitor AdSense country reports monthly |
| Data errors / outdated figures | Medium | High (YMYL) | Source register, "last updated" dates, quarterly refresh cycle, corrections policy |
| Immigration/tax info becomes wrong | High if covered in depth | High | Summaries + official links only at launch; review dates; disclaimers |
| Data licence breach | Low if checked | High | Use only open-licensed or own-collected data; document licences |
| Content production too slow for a small team | Medium | Medium | Narrow beachhead; templates for research, not for text; waves |
| Revenue target not met by month 24 | Medium | Medium | Milestones with pivot triggers; consider managed ad partners later (only with your approval) |
| Currency moves (INR) | Ongoing | Low–Medium | Track in USD; report INR at the stated rate monthly |

---

## 9. Decisions requested before Phase 2

1. **Positioning:** approve "relocation decision platform: data-sourced, decision-grade" (§6.1).
2. **Beachhead:** approve **Option 1** (English-speaking movers → global hubs, about 12 cities), with Option 2 as wave 2 (§6.2).
3. **Scope discipline:** approve the rules in §5.2–5.4 (no programmatic thin pages; immigration as summaries + official links at launch; staged country expansion).
4. **Validation sprint:** confirm you can run Keyword Planner / Trends exports (or want to subscribe to an SEO tool for a month), and confirm domain ownership of plantorelocate.com.
5. **Exchange-rate convention:** use ₹92/US$ for planning, re-checked quarterly.

**Logo:** the owner supplied the primary logo, now adopted (see `brand/brand-foundation.md`). Its skyline (London, New York, Toronto, Dubai, Sydney) fits beachhead Option 1.

Once approved, **Phase 2 (Brand identity & domain strategy)** will deliver: logo variants built from the adopted logo (wordmark, icon/favicon, monochrome, SVG master), the full colour palette and typography, brand guidelines, voice and tone, and domain/email/social setup.

---

## Sources
- USD/INR rate context: [InvestingCube — USD/INR forecast](https://www.investingcube.com/cryptocurrency/usd-inr-forecast-rupee-pulls-back-from-96-78-peak-to-92-15/), [Pound Sterling Live — USD/INR 2026 history](https://www.poundsterlinglive.com/data/currencies/usd-pairs/USDINR-exchange-rate/history/2026)
- AI Overviews impact: [Search Engine Journal — field study, organic clicks −38%](https://www.searchenginejournal.com/ai-overviews-cut-organic-clicks-38-field-study-finds/57314), [Ahrefs — AI Overviews reduce clicks by 58%](https://ahrefs.com/blog/ai-overviews-reduce-clicks-update/), [Search Engine Journal — impact on publishers](https://www.searchenginejournal.com/google-ai-overviews-impact-on-publishers-how-to-adapt-into-2026/556843/), [Search Engine Land — CTR recovery study](https://searchengineland.com/google-ai-overviews-ctr-recovery-study-475566)
- Google spam policies: [Google Search Central — March 2024 core update & spam policies](https://developers.google.com/search/blog/2024/03/core-update-spam-policies), [Google — site reputation abuse update](https://developers.google.com/search/blog/2024/11/site-reputation-abuse?hl=en)
- AdSense changes: [Google blog — evolving how publishers monetize with AdSense](https://blog.google/products/adsense/evolving-how-publishers-monetize-with-adsense/), [Search Engine Land — AdSense changes](https://searchengineland.com/google-adsense-changes-pays-publishers-434055), [SEJ — eCPM payment model](https://www.searchenginejournal.com/google-adsense-shifts-to-ecpm-payment-model/508132)
- Cost-of-living competitors: [AffordWhere — tool comparison](https://affordwhere.com/blog/best-cost-of-living-tools-comparison), [WhereNext — Numbeo alternative](https://getwherenext.com/blog/free-numbeo-alternative-cost-of-living), [AlternativeTo — Numbeo alternatives](https://alternativeto.net/software/numbeo-com/), [Wise — cost of living](https://wise.com/us/cost-of-living/)
- Teleport retirement: [Topia](https://www.topia.com/?p=6581)
- Official data: [World Bank ICP data](https://www.worldbank.org/en/programs/icp/data), [ICP 2021 price levels](https://www.worldbank.org/en/programs/icp/brief/ICP2021_DataViz_5)
