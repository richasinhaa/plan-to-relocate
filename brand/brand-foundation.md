# PlanToRelocate — Phase 2: Brand Identity & Domain Strategy

**Status:** Draft for approval · 21 December 2026
**Decided by owner:** primary logo ✅ · favicon ✅ · hosting on Railway ✅ · backend admin ✅ · modern look like Miro Fertility ✅ · beachhead Option 1 ✅
Visual sheet: [`brand-guidelines.html`](brand-guidelines.html), a single page that shows the logos, colours and type together.

---

## 1. Logo system

### 1.1 Files

| Asset | File | Use |
|---|---|---|
| Original (as supplied) | `logo/plantorelocate-logo-primary.webp` / `.png` | Archive / reference only |
| **Horizontal logo (vector)** | `logo/svg/plantorelocate-logo-horizontal.svg` | Homepage hero, About page, social banners, press, email header |
| **Emblem + compact wordmark** | `logo/svg/plantorelocate-emblem.svg` + `logo/svg/plantorelocate-wordmark-compact.svg` | **Website header (desktop and mobile), admin.** Owner asked to keep the globe-and-skyline image in the header. |
| White logo with tagline | `logo/svg/plantorelocate-logo-mono-white.svg` | Footer (navy background) |
| Compact wordmark, reversed | `logo/svg/plantorelocate-wordmark-compact-reversed.svg` | Header/footer on navy or photo backgrounds |
| Wordmark + tagline | `logo/svg/plantorelocate-wordmark.svg` / `-reversed.svg` | Footer, documents |
| Emblem (globe + skyline) | `logo/svg/plantorelocate-emblem.svg` | Social posts, loading states, decoration |
| Monochrome navy | `logo/svg/plantorelocate-logo-mono-navy.svg` | Single-colour print, watermark |
| Monochrome white | `logo/svg/plantorelocate-logo-mono-white.svg` | On photography and dark backgrounds |
| **Favicon (circle badge, owner-supplied)** | `favicon/plantorelocate-favicon-source.webp` → `../public/*` | Browser tab, bookmarks, home-screen icon, AdSense/Search site icon |

**About the SVGs:** they were traced from your raster logo, so they scale cleanly for web use, and the wordmark and skyline match the original closely. Two simplifications: the globe uses flat colour (light globe, mid-blue continents, no glow), and the swoosh uses a subtle two-stop amber gradient. For print work at very large sizes, have a designer refine the vector master once. That's optional.

### 1.2 Usage rules
- **Clear space:** keep space around the logo at least the height of the capital **"P"** in PlanTo, on all sides.
- **Minimum sizes:** horizontal logo **≥ 220 px wide** (below that the tagline can't be read); compact wordmark **≥ 120 px wide**; emblem **≥ 48 px**.
- **Header:** emblem (about 48 px tall on desktop, 40 px on mobile) beside the compact wordmark. Don't put the full horizontal logo with tagline in the sticky header; at that height the tagline is unreadable.
- **Don't:** recolour "PlanTo"/"Relocate", stretch, add shadows or outlines, rotate, put the full-colour logo on busy photos (use mono white with a dark overlay), or rewrite the tagline in another font.

### 1.3 Favicon (your supplied badge)
Generated files in `public/`: `favicon.ico` (16/32/48), `favicon-16x16.png`, `favicon-32x32.png`, `favicon-48x48.png`, `favicon-96x96.png`, `apple-touch-icon.png` (180, white background), `android-chrome-192x192.png`, `android-chrome-512x512.png`, `maskable-icon-512x512.png` (80% safe zone), and `site.webmanifest`. The area outside the circle is transparent.

**Small-size check:** the badge reads well at 48 px and above (Google search results, bookmarks, phone home screen) and is acceptable at 32 px. **At 16 px (classic browser tab) the skyline turns into a blur.** This is normal for detailed badges. If you want, a 16 px-only cut could keep the ring, swoosh and plane and drop the skyline. Your call: we'll keep your badge as is unless you approve that.

HTML to add to every page:
```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#021E39">
```
Google Search shows the favicon from the homepage. It must be a multiple of 48 px square and crawlable, which these files meet.

---

## 2. Colour palette (sampled from the logo)

| Token | Hex | Role | Contrast on white |
|---|---|---|---|
| `--navy-900` **Relocate Navy** | `#021E39` | Headlines, body text, header/footer backgrounds | 16.8 : 1 |
| `--navy-700` Flight Blue | `#0A335B` | Secondary headings, hover states | 12.8 : 1 |
| `--navy-600` Skyline Blue | `#1A4169` | Icons, chart series 1 | 10.5 : 1 |
| `--orange-600` **Relocate Orange** | `#D84B05` | Primary buttons (white bold text ≥ 18.66 px), key highlights | 4.26 : 1 (large text only) |
| `--orange-700` Deep Orange | `#B83F04` | Links, small orange text, button hover | 5.6 : 1 ✔ AA |
| `--amber-400` Horizon Amber | `#F59123` | Decorative accents, chart highlight | decorative only |
| `--blue-200` Globe Mist | `#BDD5E9` | Table stripes, info panels, chart backgrounds | background only |
| `--blue-50` | `#E3EEF7` | Calculator panels, callouts | background only |
| `--paper` | `#FFFFFF` | Page background | — |
| `--sand-50` | `#F7F5F2` | Alternate section background (warm, editorial) | — |
| `--grey-600` | `#5B6573` | Meta text (dates, bylines, sources) | ≈ 5.9 : 1 |
| `--line` | `#E3E6EA` | Dividers, table borders | — |
| Status: success / warning / error | `#1F7A4D` / `#B26B00` / `#B3261E` | Calculator validation, data flags | all ≥ 4.5 : 1 |

**Proportion guide:** about 70% white/sand, 20% navy, 8% blue tints, **≤ 2% orange**. Orange is the call-to-action colour, so scarcity keeps it effective.
**Ad safety:** keep ad slots on neutral backgrounds with a small grey "Advertisement" label. Never style them in brand orange or navy, so ads can't be mistaken for content (AdSense policy and user trust).

*Contrast ratios calculated with the WCAG 2.x formula. Values marked "≈" are to be re-verified when the CSS is built.*

---

## 3. Typography

| Role | Typeface | Why |
|---|---|---|
| Headlines & UI | **Inter** (variable, open source, SIL OFL) | Neutral, very readable, close in feel to the geometric wordmark; excellent numerals for tables and calculators (`font-variant-numeric: tabular-nums`) |
| Long-form article text | **Source Serif 4** (variable, SIL OFL) | Gives the "premium editorial publication" feel; comfortable for 2,000-word guides |
| Data / tables | Inter with tabular figures | Columns of costs line up |

**Scale (desktop / mobile):** H1 48/34 px · H2 32/26 · H3 24/21 · body (serif) 19/18 px with line-height 1.65 · UI 16 px · meta 14 px. Article text column: **max 68 characters (~680 px)**.
**Performance:** self-host both as WOFF2, Latin subset, `font-display: swap`, preload only the two critical files. No Google Fonts call at runtime (faster, and better for privacy under GDPR).

---

## 4. Visual language

**Design approach (updated 21 December 2026 at the owner's request, "modern 2026 look"):**
- **Type:** Bricolage Grotesque for headings (display), Inter for UI, Source Serif 4 for long-form article text.
- **Heroes:** deep navy (`#010F1F`) with soft orange and blue glows and a faint grid; headline accent in an orange→amber gradient. Inner pages get a light version of the glow behind the header.
- **Header:** floating, translucent pill bar with blur; pill-shaped buttons throughout.
- **Cards:** 24–28 px radius, hairline borders, soft shadow on hover with a slight lift and an arrow cue. Tools use a bento layout on the homepage.
- **Orange** stays the main call-to-action colour; gradients are used for accents (icons, CTA band, headline highlight), never behind body text.
- **Motion:** slow float/orbit on hero decoration only, switched off for `prefers-reduced-motion`; hover transitions ≤ 200 ms.
- Cards stack one per row on phones; short, plain copy; semantic badges for "Official data" / "Estimate".

- **Photography:** real places at human scale (streets, homes, transit, markets), not airport and suitcase clichés. Natural light, slightly cool grade to match the navy palette. Sources: own photos, licensed stock, or properly attributed CC-licensed images. Every image gets written alt text and a credit.
- **Icons:** single-weight line icons (e.g., Lucide, ISC licence) in Navy, 1.75 px stroke.
- **Data visualisation:** navy, skyline blue and amber as the first three series; Globe Mist for gridlines. Every chart gets a source line and date beneath it.
- **Motion:** none beyond small hover/focus transitions (≤ 150 ms). No parallax, carousels or auto-playing media (better for Core Web Vitals and ad viewability).
- **Trust patterns, used everywhere:** "Last updated" date, "Sources" box, "Official data" vs "Estimate" badges, author box with credentials.

---

## 5. Voice and tone
**Voice:** a well-informed friend who has done the research: calm, precise, honest.

| We are | We are not |
|---|---|
| Clear: "Rent takes about 40% of a typical salary here." | Hype: "Dubai is a TAX-FREE PARADISE!" |
| Specific and dated: "As of Q3 2026, …" | Vague: "Prices are quite high." |
| Balanced: pros *and* trade-offs | Promotional or salesy |
| Honest about limits: "This is an estimate; check the official source." | Giving personal legal, tax or financial advice |
| International English, with UK/US variants handled consistently | Slang, clickbait, fear-based headlines |

**House style:** British English spelling site-wide (our main markets are UK, UAE, AU, IE and EU), except pages targeting US readers, which use US spelling and units. Currencies are always shown with an ISO code on first mention (e.g., "AED 8,500 (≈ US$2,315, rate as of 1 Dec 2026)"). Dates use "21 December 2026" format.

**Standard disclaimers** (short, at the end of relevant pages, linked to full policies):
- *Money:* "General information only, not financial or tax advice."
- *Immigration:* "Rules change. Always check the official government source linked above before making decisions. Last reviewed: {date}."

---

## 6. Domain, hosting & infrastructure strategy

### 6.1 Domain
- **Canonical host:** `https://www.plantorelocate.com`. Redirect the apex `plantorelocate.com` → `www` with a 301. *(Why www: simpler CNAME setup on Railway, and cookie isolation. Apex is also fine if you prefer; just pick one and never change it.)*
- **One global domain with subfolders**, not ccTLDs or subdomains per country. All authority builds on one domain, which suits a small team. Country targeting is done in the content (e.g., `/countries/united-arab-emirates/`). Add **hreflang** only if we later publish genuine en-US / en-GB variants of the same page.
- **Defensive registrations (optional, low cost):** `plantorelocate.co.uk`, `plantorelocate.ae` (has registration requirements; check eligibility), `plantorelocate.net`, all 301-redirected to `.com`. Also consider common typos such as `plan2relocate.com`.
- **Registrar settings:** enable registrar lock, auto-renew, 2FA, and WHOIS privacy.

### 6.2 Hosting on Railway (your choice) and what it means
Railway runs containerised apps with Git-based deploys, which works well for this project. Recommended setup:

```
Visitor → Cloudflare (DNS, CDN cache, WAF, SSL) → Railway service (web app) → [optional] Railway Postgres
```

- **Put Cloudflare in front.** Railway serves from a limited set of regions. Your readers are in the US, UK, EU, UAE, AU and SG, so a global CDN cache is essential for speed (Core Web Vitals) and to keep Railway compute costs low. Cloudflare also handles CNAME flattening if you ever want the apex domain.
- **Stack (updated: same foundation as Miro Fertility).** You want a backend admin and a modern site like Miro Fertility, so the recommendation is now to **reuse the Miro Fertility stack**, which is already proven on Railway:
  - **Next.js (App Router, TypeScript) + Tailwind CSS 4 + lucide icons**, the same as Miro. Public pages are statically generated or ISR-cached, so they stay fast with ads.
  - **Railway Postgres + Prisma** for articles, cities, countries and the cost dataset.
  - **NextAuth with an `ADMIN` / `EDITOR` role** protecting `/admin` (Google sign-in + password), enforced in middleware like Miro.
  - Reuse proven Miro patterns rather than rebuilding them: Markdown blog editor with draft/publish, FAQ JSON-LD, AdSense loader and cookie-consent banner, `sitemap.ts`, `robots.ts`, RSS, `llms.txt`, `ads.txt`, IndexNow, `/api/health` + `railway.json` health checks.
  - Why not WordPress: two systems to run on Railway (PHP + MySQL), plugin patching, heavier pages, and none of the Miro code could be reused. Why not pure static (Astro): no real admin for non-technical editing.
- **Backend admin (`/admin`): planned modules**. Detailed specs come in Phase 3:

  | Module | What it does |
  |---|---|
  | Dashboard | Drafts awaiting review, pages due for re-review, stale data alerts, top pages |
  | Articles | Markdown editor; workflow **Draft → In review → Fact-checked → Published**; author, reviewer, "last reviewed" date, sources list, FAQs, featured image + alt text, internal-link suggestions |
  | Countries & Cities | Structured guide data (currency, units, summary, key facts) feeding country/city page templates |
  | Cost dataset | Every figure with **value, currency, unit, source URL, source type (Official / Estimate), reference date**; CSV import; change history |
  | Exchange rates | Rates used across tools, with date and source |
  | Tools | Assumptions and default values for each calculator, editable without a code deploy |
  | Authors & Editors | Profiles, credentials, bios (E-E-A-T); user roles |
  | SEO & redirects | Meta titles/descriptions, canonical, noindex flag, 301 redirect manager |
  | Ads | Toggle ad slots per template/page, keep ads off trust and policy pages |
  | Media | Image library with credits, licence and alt text |
  | Audit log | Who changed what, when (supports fact-checking and corrections) |
- **Environments:** `production` (main branch) and `staging` (preview) on Railway; staging is noindexed and password-protected.

### 6.3 Email (owner decision)
- **One address for everything: `myplantorelocate@gmail.com`.** It's used for the Contact page, corrections, privacy requests, editorial enquiries, account sign-ups (Google Search Console, GA4, AdSense, Cloudflare, Railway, social handles) and the admin's first ADMIN user.
- Pages that show it: Contact, Corrections, Privacy Policy, Cookie Policy, Terms, Editorial Policy, Fact-Checking Policy, and the footer contact link. The admin stores it as one site setting (`contactEmail`), so a change later is one edit.
- **Sending email from the site** (admin invites, password resets): Gmail can't be the sender address for a sending service like Resend. Those emails are sent from `no-reply@plantorelocate.com`, which only needs Resend's DNS records in Cloudflare (SPF/DKIM), with **reply-to `myplantorelocate@gmail.com`**. No domain mailbox is needed.
- Optional later: a domain address such as `hello@plantorelocate.com` that forwards to the Gmail (Cloudflare Email Routing). It looks more established, and replies still land in the same inbox. Not required for launch.
- Show the address on pages as plain text (or lightly obfuscated) rather than inside a form that sends from the site, so messages go straight to the inbox.

### 6.4 Social handles to secure now (even if unused)
`plantorelocate` on: X, Instagram, LinkedIn (company page), Facebook, YouTube, Pinterest (useful for "best cities" visual content), Threads, TikTok, Reddit (account for listening only, no self-promotion).
Use the **emblem** or **favicon badge** as the avatar and the horizontal logo on banners.

### 6.5 Accounts to create in Phase 2/3
Google Search Console (domain property via DNS TXT record), Google Analytics 4, Google Ads account (only for Keyword Planner access during validation), AdSense (apply later, after Phase 7 readiness), Cloudflare, Railway, Bing Webmaster Tools.

---

## 7. Risks & checks for this phase

| Item | Action |
|---|---|
| Landmark imagery in logo (e.g., Sydney Opera House) | Include in the trademark/clearance check (Phase 1, Task 6) before print or merchandise use |
| Trademark for "PlanToRelocate" | Search USPTO, UKIPO, EUIPO, IP India; consider filing in India and the UK |
| Favicon at 16 px | Accept as is, or approve a simplified 16 px cut |
| Railway region latency | Mitigated by Cloudflare caching; test TTFB from US/UK/UAE/AU after launch |

---

## 8. Decisions requested before Phase 3 (website architecture)

1. Approve the **logo system** (§1), including the compact wordmark in the site header.
2. Approve the **palette and typography** (§2–3): Inter + Source Serif 4.
3. Approve the **voice and British-English house style** (§5).
4. Approve **www.plantorelocate.com + Cloudflare in front of Railway** (§6.1–6.2).
5. Approve the stack: **Next.js + Postgres + custom `/admin` on Railway, reusing Miro Fertility patterns** (§6.2).
6. Favicon at 16 px: keep as is, or approve a simplified small cut.
