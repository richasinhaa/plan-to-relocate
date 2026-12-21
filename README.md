# PlanToRelocate

**plantorelocate.com** · *Your World. Your Next Move.*

A global relocation decision platform that helps people decide where to live, work and build their future. It runs on official, dated data and on working tools.

## Project phases

| Phase | Deliverable | Status |
|---|---|---|
| 1. Business & market validation | [docs/phase-1-business-validation.md](docs/phase-1-business-validation.md) | Approved (Option 1 beachhead) |
| 2. Brand identity & domain | [brand/brand-foundation.md](brand/brand-foundation.md) · [visual sheet](brand/brand-guidelines.html) | Approved |
| 3. Website architecture | [docs/phase-3-website-architecture.md](docs/phase-3-website-architecture.md) · [draft data model](docs/architecture/schema.prisma) | Approved |
| 4. Keyword research & first 100 articles | [docs/phase-4-content-roadmap.md](docs/phase-4-content-roadmap.md) · Admin → Content roadmap | Draft, awaiting approval |
| 5. Homepage & website design | Built: public site, tools and admin (`src/`) | Ready to deploy |
| 6. Interactive tools | 3 tools built (`/tools/`) | Ready to deploy |
| 7. SEO, analytics & AdSense | — | Not started |
| 8. Launch & growth | — | Not started |

## Owner decisions so far
- Beachhead: Option 1, English-speaking movers → global hubs (about 12 cities)
- Logo and favicon: owner-supplied (`brand/`), vector variants traced into `brand/logo/svg/`
- Hosting: Railway, with Cloudflare in front
- Email: myplantorelocate@gmail.com for all contact, policies and account sign-ups
- Backend admin at `/admin`, and a modern product look like Miro Fertility. The proposed stack reuses Miro Fertility's foundation (Next.js, Tailwind, Prisma/Postgres, NextAuth).

## Deploy
See [docs/deploy-railway.md](docs/deploy-railway.md) for Railway, domain and AdSense steps.
