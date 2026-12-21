# Deploying PlanToRelocate on Railway

The site is a single Next.js app (public site + admin at `/admin/`) backed by Postgres. On every start, `npm start` applies pending database migrations and runs an idempotent seed, then starts the server; Railway then checks `/api/health/`.

## 1. Create the project
1. Railway → **New Project** → **Deploy from GitHub repo** → `richasinhaa/plan-to-relocate`.
   - Branch: `claude/upbeat-keller-2wwykn` (or merge it into `main` first and deploy `main`).
2. In the same project, **+ New** → **Database** → **PostgreSQL**.

## 2. Set variables on the web service
| Variable | Value |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (Railway reference, pick it from the dropdown) |
| `AUTH_SECRET` | a long random string: run `openssl rand -base64 32` or use Railway's "Generate" |
| `ADMIN_EMAIL` | `myplantorelocate@gmail.com` |
| `ADMIN_INITIAL_PASSWORD` | the admin password, 8+ characters. Applied on the next deploy whenever you change it |
| `SITE_URL` | `https://www.plantorelocate.com` (or the `*.up.railway.app` URL until the domain is connected) |
| `SITE_INDEXABLE` | leave unset: production is indexable by default. Set `false` only to hide a staging copy. |
| `GA_MEASUREMENT_ID` | optional, `G-…` |
| `GOOGLE_SITE_VERIFICATION` | optional: the `content` value from Search Console's HTML-tag method |

Deploy. The first deploy creates the tables, seeds settings, the 8 countries and 12 cities as **drafts**, the cost-data definitions (no values), and the first admin.

## 3. First sign-in
1. Open `https://<your-domain>/admin/` and sign in with `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD`.
2. **Account** → change the password.
3. Delete `ADMIN_INITIAL_PASSWORD` from Railway variables.

### Can't sign in?
Open `/api/health/` on your site. It shows yes/no checks only, never values:
- **`tables: false`**: the database isn't set up; redeploy.
- **`authSecret: false`**: add `AUTH_SECRET`.
- **`adminAccount: false`**: no admin account exists yet.

To set a new password without a shell, add `ADMIN_RESET_PASSWORD` with a new 8+ character password. Railway redeploys, and the deploy log shows "Reset the password for …". Sign in, then delete that variable.

## 4. Connect the domain (Cloudflare DNS)
1. Railway → web service → **Settings → Networking → Custom Domain**: add `www.plantorelocate.com` and `plantorelocate.com`.
2. In Cloudflare DNS, add the CNAME records Railway shows. Leave them **DNS only (grey cloud)** until Railway shows the certificate as issued; you can then switch to **Proxied** with SSL/TLS mode **Full**.
3. The app 301-redirects `plantorelocate.com` → `www.plantorelocate.com`.
4. Set `SITE_URL=https://www.plantorelocate.com` and redeploy.

## 5. Drafts, images and publishing
- Written drafts (articles, section intros, country overviews, city guides) live in `src/content/` and are loaded into the admin as **drafts** on each deploy. Loading only fills empty drafts; it never overwrites your edits and never publishes.
- **Admin → Media**: upload images (JPG/PNG/WebP/AVIF, up to 15 MB). They are resized and stored in the database; no extra storage service is needed.
- To publish an article: open it, check the **Fact-check first** notes in the brief, add a featured image (with alt text), author and reviewer, use **Preview**, then move it through In review → Fact-checked → Published.

## 6. Before applying for AdSense
The admin dashboard shows a live **AdSense readiness** checklist. In short:
- Publish 40+ original, well-researched articles (each needs sources, author, reviewer, 3+ internal links).
- Publish sections (each needs 8+ published articles; empty sections stay hidden and return 404).
- Publish countries/cities only with real content (city: 3+ guide sections; country: an overview). Empty listings are hidden from menus and return 404.
- Add real author profiles (Authors listing appears once one exists).
- Have the Privacy Policy and Terms reviewed by a qualified professional.

Then:
1. Make sure `SITE_INDEXABLE` is not set to `false` (production is indexable by default: robots.txt and the sitemap open up).
2. Add the site in Google Search Console and submit `/sitemap.xml`.
3. Apply for AdSense. When approved: **Admin → Settings & ads** → enter the publisher ID (this also serves `/ads.txt`), add ad-unit slot IDs, tick **Show ads**.
4. In AdSense → **Privacy & messaging**, publish the GDPR consent message (Google-certified CMP) for UK/EEA/Swiss visitors.

## Local development
```bash
cp .env.example .env   # fill in a local Postgres URL and AUTH_SECRET
npm install
npx prisma migrate dev
npm run seed
npm run dev
```
