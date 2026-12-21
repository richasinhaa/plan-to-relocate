# Phase 4: Keyword map and the first 100 articles

**Status:** draft for approval · generated from `src/content/roadmap.json` (run `node scripts/roadmap-doc.mjs` after editing it).

## How this was built
- **No invented numbers.** Search volumes, keyword difficulty and CPC are not shown, because they can only come from your Keyword Planner / SEO-tool exports. Every keyword below is marked *to be validated*. Once exports arrive, reorder within each wave by demand; drop any keyword with no measurable demand.
- **One keyword, one URL.** Each primary keyword is unique across the list and does not compete with pages the site already owns:
  - "cost of living in {city}" belongs to `/cities/{city}/cost-of-living/` (data pages);
  - "living in / moving to {city}" belongs to `/cities/{city}/` (city guides);
  - "{city} vs {city}" belongs to `/compare/{pair}/`.
  Articles therefore target salary, budget, renting, process and decision questions.
- **Beachhead Option 1:** English-speaking movers (UK, US, Canada, Australia, Ireland) heading to the 12 launch cities.
- **Official sources first** for every article, listed per row. Immigration-related rows are flagged and move to a 1-month review cycle; they summarise and link to the official page rather than advise.
- **Internal links:** every article has at least three planned links to tools, city pages or other roadmap articles. Writers link only pages that are published at the time.

## In the admin
**Admin → Content roadmap** lists all 100 and creates draft articles per wave with the brief, primary keyword and immigration flag filled in. Publishing still requires 700+ words, sources, author, reviewer, meta tags and 3+ internal links.

## Totals
| Section | Articles |
|---|---|
| Cost of Living | 22 |
| Housing | 13 |
| Relocation | 21 |
| Career | 10 |
| Money | 10 |
| Education & Family | 8 |
| Lifestyle | 8 |
| Where to Live | 8 |
| **Total** | **100** |

## Wave 1 — AdSense application (40 articles). Opens Cost of Living, Housing and Relocation; each passes the 8-article rule.

| # | Title | URL | Primary keyword | Market | Notes |
|---|---|---|---|---|---|
| 1 | What salary do you need to live comfortably in London? | `/cost-of-living/salary-to-live-comfortably-london/` | salary needed to live comfortably in london | GB |  |
| 2 | What salary do you need to live comfortably in Dubai? | `/cost-of-living/salary-to-live-comfortably-dubai/` | salary needed to live comfortably in dubai | AE |  |
| 3 | What salary do you need to live comfortably in Toronto? | `/cost-of-living/salary-to-live-comfortably-toronto/` | salary needed to live comfortably in toronto | CA |  |
| 4 | What salary do you need to live comfortably in Sydney? | `/cost-of-living/salary-to-live-comfortably-sydney/` | salary needed to live comfortably in sydney | AU |  |
| 5 | What salary do you need to live comfortably in Singapore? | `/cost-of-living/salary-to-live-comfortably-singapore/` | salary needed to live comfortably in singapore | SG |  |
| 6 | What salary do you need to live comfortably in Dublin? | `/cost-of-living/salary-to-live-comfortably-dublin/` | salary needed to live comfortably in dublin | IE |  |
| 7 | What salary do you need to live comfortably in Amsterdam? | `/cost-of-living/salary-to-live-comfortably-amsterdam/` | salary needed to live comfortably in amsterdam | NL |  |
| 8 | How to compare the cost of living between two countries | `/cost-of-living/compare-cost-of-living-between-countries/` | how to compare cost of living between countries | GLOBAL |  |
| 9 | Purchasing power parity explained for people moving abroad | `/cost-of-living/purchasing-power-parity-explained/` | purchasing power parity explained | GLOBAL |  |
| 10 | Monthly budget for a single person in Dubai, line by line | `/cost-of-living/monthly-budget-single-person-dubai/` | monthly budget single person dubai | AE |  |
| 11 | Monthly budget for a family of four in London | `/cost-of-living/family-budget-london/` | monthly cost family of four london | GB |  |
| 12 | Is a job offer abroad worth it? How to compare salaries across countries | `/cost-of-living/compare-job-offers-across-countries/` | how to compare salaries between countries | GLOBAL | commercial-investigation |
| 13 | The hidden costs of living abroad that most budgets miss | `/cost-of-living/hidden-costs-living-abroad/` | hidden costs of living abroad | GLOBAL |  |
| 14 | DEWA bills explained: what electricity and water cost in Dubai | `/cost-of-living/dewa-bills-explained/` | dewa bill average | AE |  |
| 15 | Renting in the UK as a newcomer: what to expect | `/housing/renting-in-the-uk-newcomers/` | renting in the uk as a newcomer | GB |  |
| 16 | Renting in Dubai: Ejari, deposits and cheques explained | `/housing/renting-in-dubai-guide/` | renting in dubai guide | AE |  |
| 17 | Renting in Toronto as a newcomer: credit history, deposits and your rights | `/housing/renting-in-toronto-newcomer/` | renting in toronto as a newcomer | CA |  |
| 18 | Renting in Sydney: bonds, applications and what agents ask for | `/housing/renting-in-sydney-guide/` | renting in sydney | AU |  |
| 19 | Renting in Dublin: RTB registration, deposits and rent pressure zones | `/housing/renting-in-dublin-guide/` | renting in dublin | IE |  |
| 20 | Renting in Amsterdam: registration, the points system and avoiding scams | `/housing/renting-in-amsterdam-guide/` | renting in amsterdam | NL |  |
| 21 | HDB or condo? Renting in Singapore as an expat | `/housing/hdb-vs-condo-expats/` | hdb vs condo for expats | SG |  |
| 22 | Rental scams targeting people moving abroad, and how to spot them | `/housing/rental-scams-moving-abroad/` | rental scams abroad | GLOBAL |  |
| 23 | Deposits and upfront rent: what to budget for when you move abroad | `/housing/upfront-rent-costs-moving-abroad/` | upfront costs renting abroad | GLOBAL |  |
| 24 | Furnished or unfurnished? Choosing a rental when you relocate | `/housing/furnished-vs-unfurnished-relocation/` | furnished vs unfurnished rental | GLOBAL |  |
| 25 | International relocation checklist: 12 weeks to moving day | `/relocation/international-relocation-checklist/` | international relocation checklist | GLOBAL |  |
| 26 | How much does it cost to move abroad? Building your relocation budget | `/relocation/cost-to-move-abroad/` | how much does it cost to move abroad | GLOBAL |  |
| 27 | Should you ship your furniture or sell it before moving abroad? | `/relocation/ship-or-sell-furniture-moving-abroad/` | should i ship my furniture abroad | GLOBAL |  |
| 28 | Moving from the UK to the UAE: a step-by-step plan | `/relocation/moving-uk-to-uae/` | moving from uk to uae | GB | Immigration (1-month review).  |
| 29 | Moving from the UK to Canada: a planning timeline | `/relocation/moving-uk-to-canada/` | moving from uk to canada | GB | Immigration (1-month review).  |
| 30 | Moving from the UK to Australia: a planning timeline | `/relocation/moving-uk-to-australia/` | moving from uk to australia | GB | Immigration (1-month review).  |
| 31 | Moving from the US to the UK: a planning timeline | `/relocation/moving-us-to-uk/` | moving from us to uk | US | Immigration (1-month review).  |
| 32 | Moving from the US to Portugal: a planning timeline | `/relocation/moving-us-to-portugal/` | moving from us to portugal | US | Immigration (1-month review).  |
| 33 | UAE residence visa and Emirates ID: the steps after you land | `/relocation/uae-residence-visa-emirates-id-steps/` | emirates id process | AE | Immigration (1-month review).  |
| 34 | Your first week in the UK: bank account, NI number and GP | `/relocation/first-week-in-the-uk-checklist/` | things to do after moving to the uk | GB | Immigration (1-month review).  |
| 35 | Your first week in Canada: SIN, health card and bank account | `/relocation/first-week-in-canada-checklist/` | things to do after arriving in canada | CA |  |
| 36 | Your first week in Australia: TFN, Medicare and bank account | `/relocation/first-week-in-australia-checklist/` | things to do after arriving in australia | AU |  |
| 37 | Opening a bank account before you move abroad | `/relocation/open-bank-account-before-moving-abroad/` | open bank account before moving abroad | GLOBAL |  |
| 38 | Moving abroad with pets: costs, timelines and paperwork | `/relocation/moving-abroad-with-pets/` | moving abroad with pets | GLOBAL |  |
| 39 | International movers: how to get and compare quotes | `/relocation/compare-international-movers-quotes/` | international movers quotes | GLOBAL | commercial-investigation |
| 40 | Shipping your car abroad or buying locally: how to decide | `/relocation/ship-car-abroad-or-buy/` | shipping car abroad worth it | GLOBAL |  |

## Wave 2 — Career and Money (30 articles). Completes salary guides for all 12 launch cities.

| # | Title | URL | Primary keyword | Market | Notes |
|---|---|---|---|---|---|
| 41 | How UAE salary packages work: basic pay, housing and transport allowances | `/career/uae-salary-package-explained/` | uae salary package breakdown | AE |  |
| 42 | End-of-service gratuity in the UAE explained | `/career/uae-end-of-service-gratuity/` | uae gratuity calculation | AE |  |
| 43 | Getting a job in Canada from abroad: what employers expect | `/career/job-in-canada-from-abroad/` | how to get a job in canada from abroad | CA | Immigration (1-month review).  |
| 44 | How to get a job in Dubai from the UK | `/career/job-in-dubai-from-uk/` | how to get a job in dubai from uk | GB |  |
| 45 | UK Skilled Worker visa salary thresholds explained | `/career/uk-skilled-worker-salary-threshold/` | skilled worker visa salary threshold | GLOBAL | Immigration (1-month review).  |
| 46 | Singapore Employment Pass: the COMPASS framework in plain English | `/career/singapore-compass-framework/` | compass framework singapore | SG | Immigration (1-month review).  |
| 47 | Negotiating a relocation package: what to ask for | `/career/negotiate-relocation-package/` | relocation package negotiation | GLOBAL |  |
| 48 | Working remotely from another country: what to check first | `/career/working-remotely-from-abroad/` | working remotely from another country | GLOBAL | Immigration (1-month review).  |
| 49 | CV formats by country: UK, US, Canada, Australia and the UAE | `/career/cv-format-by-country/` | cv format by country | GLOBAL |  |
| 50 | Notice periods, probation and contracts: how they differ abroad | `/career/employment-contracts-abroad-differences/` | employment contract differences by country | GLOBAL |  |
| 51 | How international money transfer fees and exchange-rate margins work | `/money/sending-money-abroad-fees/` | how international money transfer fees work | GLOBAL |  |
| 52 | Emergency fund for moving abroad: how much to save | `/money/emergency-fund-moving-abroad/` | how much to save before moving abroad | GLOBAL |  |
| 53 | Building a credit history in a new country | `/money/build-credit-history-new-country/` | build credit history new country | GLOBAL |  |
| 54 | Does the UAE have income tax? What newcomers should know | `/money/uae-income-tax-explained/` | does uae have income tax | AE |  |
| 55 | The UK Statutory Residence Test in plain English | `/money/uk-statutory-residence-test/` | statutory residence test explained | GB |  |
| 56 | What happens to your pension when you move abroad | `/money/pensions-moving-abroad/` | what happens to my pension if i move abroad | GB |  |
| 57 | Currency risk when your salary and costs are in different currencies | `/money/currency-risk-expats/` | currency risk expats | GLOBAL |  |
| 58 | Health insurance abroad: local plans vs international cover | `/money/expat-health-insurance-local-vs-international/` | international health insurance vs local | GLOBAL | commercial-investigation |
| 59 | Budgeting your first three months abroad | `/money/first-three-months-abroad-budget/` | budget first months abroad | GLOBAL |  |
| 60 | Keeping your home bank account after you move abroad | `/money/keep-home-bank-account-abroad/` | can i keep my uk bank account if i move abroad | GB |  |
| 61 | What salary do you need to live comfortably in Manchester? | `/cost-of-living/salary-to-live-comfortably-manchester/` | salary needed to live comfortably in manchester | GB |  |
| 62 | What salary do you need to live comfortably in Abu Dhabi? | `/cost-of-living/salary-to-live-comfortably-abu-dhabi/` | salary needed to live comfortably in abu dhabi | AE |  |
| 63 | What salary do you need to live comfortably in Vancouver? | `/cost-of-living/salary-to-live-comfortably-vancouver/` | salary needed to live comfortably in vancouver | CA |  |
| 64 | What salary do you need to live comfortably in Melbourne? | `/cost-of-living/salary-to-live-comfortably-melbourne/` | salary needed to live comfortably in melbourne | AU |  |
| 65 | What salary do you need to live comfortably in Lisbon? | `/cost-of-living/salary-to-live-comfortably-lisbon/` | salary needed to live comfortably in lisbon | PT |  |
| 66 | Monthly budget for a single person in Singapore | `/cost-of-living/monthly-budget-single-person-singapore/` | monthly budget single person singapore | SG |  |
| 67 | Monthly budget for a single person in Toronto | `/cost-of-living/monthly-budget-single-person-toronto/` | monthly budget single person toronto | CA |  |
| 68 | Renting in Lisbon: contracts, deposits and finding a flat | `/housing/renting-in-lisbon-guide/` | renting in lisbon | PT |  |
| 69 | Renting in Vancouver: the Residential Tenancy Branch and your rights | `/housing/renting-in-vancouver-guide/` | renting in vancouver | CA |  |
| 70 | Buying or renting after a move abroad: the break-even question | `/housing/buy-or-rent-after-moving-abroad/` | should i buy or rent after moving abroad | GLOBAL |  |

## Wave 3 — Family, Lifestyle, Where to Live (30 articles). Opens the last three sections; adds four more moving corridors.

| # | Title | URL | Primary keyword | Market | Notes |
|---|---|---|---|---|---|
| 71 | International schools in Dubai: fees, KHDA ratings and how to choose | `/education/international-schools-dubai-fees-ratings/` | international schools dubai fees | AE |  |
| 72 | International or local school? Choosing when you relocate | `/education/international-vs-local-schools/` | international vs local schools | GLOBAL |  |
| 73 | Moving abroad with children: a planning checklist | `/education/moving-abroad-with-kids/` | moving abroad with children | GLOBAL | Immigration (1-month review).  |
| 74 | Childcare costs abroad: what to budget for under-3s | `/education/childcare-costs-abroad/` | childcare costs abroad | GLOBAL |  |
| 75 | UK school admissions for children arriving from abroad | `/education/uk-school-admissions-from-abroad/` | school admissions uk moving from abroad | GB |  |
| 76 | Schools in Singapore for expat families | `/education/singapore-schools-expat/` | schools in singapore for expats | SG |  |
| 77 | Studying in Canada or Australia: costs and work rights compared | `/education/study-canada-vs-australia/` | study in canada vs australia | GLOBAL | Immigration (1-month review).  |
| 78 | Choosing a neighbourhood around schools after a move | `/education/choose-neighbourhood-schools/` | choosing a neighbourhood for schools | GLOBAL |  |
| 79 | Healthcare in the UAE: mandatory insurance and how it works | `/lifestyle/uae-healthcare-explained/` | uae healthcare system for expats | AE |  |
| 80 | Registering with a GP in the UK as a newcomer | `/lifestyle/register-gp-uk-newcomer/` | how to register with a gp uk | GB |  |
| 81 | Medicare for newcomers to Australia: who qualifies | `/lifestyle/medicare-newcomers-australia/` | medicare eligibility new migrants | AU |  |
| 82 | Getting a UAE driving licence: exchange or tests | `/lifestyle/uae-driving-licence-exchange/` | uae driving licence exchange | AE |  |
| 83 | Exchanging a foreign driving licence in the UK | `/lifestyle/exchange-foreign-driving-licence-uk/` | exchange foreign driving licence uk | GB |  |
| 84 | Culture shock and settling in: practical steps for the first year | `/lifestyle/culture-shock-settling-in/` | culture shock moving abroad | GLOBAL |  |
| 85 | Making friends after moving abroad | `/lifestyle/making-friends-after-moving-abroad/` | making friends after moving abroad | GLOBAL |  |
| 86 | How climate should factor into where you live | `/lifestyle/climate-choosing-where-to-live/` | climate when choosing where to live | GLOBAL |  |
| 87 | Choosing a city as an English speaker moving abroad: a decision framework | `/where-to-live/choosing-a-city-english-speakers/` | best cities for english speakers to move to | GLOBAL | commercial-investigation |
| 88 | How to choose a country to move to: a step-by-step framework | `/where-to-live/how-to-choose-a-country-to-move-to/` | how to choose a country to move to | GLOBAL |  |
| 89 | Where could you afford to live on a £50,000 salary? | `/where-to-live/where-can-i-afford-50000-salary/` | where can i live on 50k salary | GB |  |
| 90 | 'Tax-free salary' destinations: what tax-free really means | `/where-to-live/tax-free-salary-countries-explained/` | tax free salary countries | GLOBAL |  |
| 91 | Quality-of-life indexes explained: what they measure and what they miss | `/where-to-live/quality-of-life-index-explained/` | quality of life index explained | GLOBAL |  |
| 92 | Moving abroad for a better work-life balance: what the data shows | `/where-to-live/work-life-balance-abroad/` | countries with best work life balance | GLOBAL |  |
| 93 | How to read city crime and safety statistics | `/where-to-live/read-city-crime-statistics/` | how to read crime statistics | GLOBAL |  |
| 94 | Planning a scouting trip before you move | `/where-to-live/relocation-scouting-trip-checklist/` | relocation scouting trip checklist | GLOBAL |  |
| 95 | Moving from the UK to Singapore: a planning timeline | `/relocation/moving-uk-to-singapore/` | moving from uk to singapore | GB | Immigration (1-month review).  |
| 96 | Moving from the UK to the Netherlands: a planning timeline | `/relocation/moving-uk-to-netherlands/` | moving from uk to netherlands | GB | Immigration (1-month review).  |
| 97 | Moving from the US to Canada: a planning timeline | `/relocation/moving-us-to-canada/` | moving from us to canada | US | Immigration (1-month review).  |
| 98 | Moving from the UK to Ireland: a planning timeline | `/relocation/moving-uk-to-ireland/` | moving from uk to ireland | GB | Immigration (1-month review).  |
| 99 | Moving back home: planning repatriation | `/relocation/repatriation-moving-back-home/` | moving back home after living abroad | GLOBAL |  |
| 100 | Monthly budget for a family in Dubai | `/cost-of-living/family-budget-dubai/` | cost of living family dubai | AE |  |

## Briefs
The angle, official sources and planned links for each article are in `src/content/roadmap.json` and appear in the admin on each draft.

## Decisions requested
1. Approve the list and wave order (or tell me what to drop or add).
2. Share Keyword Planner / Trends exports when ready so I can reorder by demand.
3. Confirm who writes and who fact-checks, so author and reviewer profiles can be added.
