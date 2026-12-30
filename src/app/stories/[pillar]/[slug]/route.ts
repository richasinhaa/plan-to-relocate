import { absoluteUrl, pillarInfo, SITE_NAME } from "@/lib/site";
import { guidePath, storyGuide, storyImage, storyPath, takeaways } from "@/lib/stories";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// AMP allows only its own scripts and one inline style block (under 75 KB).
const CSS = `
amp-story{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,Helvetica,Arial,sans-serif;color:#fff}
.shade{background:linear-gradient(180deg,rgba(3,16,31,.55) 0%,rgba(3,16,31,.05) 30%,rgba(3,16,31,.35) 55%,rgba(3,16,31,.92) 80%,rgba(3,16,31,.97) 100%)}
.dim{background:linear-gradient(180deg,rgba(3,16,31,.35) 0%,rgba(3,16,31,.55) 35%,rgba(3,16,31,.9) 65%,rgba(3,16,31,.96) 100%)}
.pad{padding:56px 28px 40px}
.tag{display:inline-block;background:#EA580C;color:#fff;font-weight:700;font-size:13px;letter-spacing:.14em;text-transform:uppercase;padding:8px 14px;border-radius:999px}
.bar{width:56px;height:6px;border-radius:6px;background:#F59E0B;margin:0 0 18px}
h1{font-size:34px;line-height:1.08;font-weight:800;letter-spacing:-.02em;margin:0;text-shadow:0 2px 18px rgba(0,0,0,.35)}
.brand{font-weight:700;font-size:15px;opacity:.92;margin-top:18px}
.num{font-size:15px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#FDBA74;margin:0 0 12px}
.point{font-size:25px;line-height:1.3;font-weight:700;margin:0}
.point.s{font-size:21px}
.point.xs{font-size:18px}
.end h2{font-size:30px;line-height:1.12;font-weight:800;margin:0 0 14px}
.end p{font-size:18px;line-height:1.45;margin:0;opacity:.92}
.date{font-size:13px;opacity:.8;margin-top:14px}
.top{padding:22px 16px 0 max(14%,60px);align-content:start;justify-items:start}
.close{pointer-events:auto;display:flex;border:0;padding:0;cursor:pointer;align-items:center;justify-content:center;width:40px;height:40px;border-radius:999px;background:rgba(255,255,255,.95);color:#06213D;font-size:22px;font-weight:700;line-height:1;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.btns{display:grid;gap:12px;margin-top:26px}
.btn{display:block;text-align:center;text-decoration:none;font-weight:700;font-size:17px;padding:15px 20px;border-radius:999px}
.btn.primary{background:#EA580C;color:#fff;box-shadow:0 10px 26px rgba(234,88,12,.35)}
.btn.ghost{background:rgba(255,255,255,.12);color:#fff;border:1.5px solid rgba(255,255,255,.55)}
`;

export async function GET(req: Request, { params }: { params: Promise<{ pillar: string; slug: string }> }) {
  const { pillar, slug } = await params;
  const a = await storyGuide(pillar, slug);
  if (!a || !a.featuredImage) return new Response("Not found", { status: 404 });
  const points = takeaways(a.summary);
  const info = pillarInfo(a.pillar);
  const url = absoluteUrl(storyPath(a));
  const guide = absoluteUrl(guidePath(a));
  const bg = storyImage(a.featuredImage.url, 1080);
  const poster = storyImage(a.featuredImage.url, 640);
  const updated = a.lastSubstantiveAt ?? a.publishedAt ?? a.updatedAt;
  const when = updated.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  const size = (t: string) => (t.length > 220 ? " xs" : t.length > 150 ? " s" : "");
  const photo = `<amp-img src="${esc(bg)}" width="1080" height="1440" layout="fill" object-fit="cover" alt="${esc(a.featuredImage.alt)}"></amp-img>`;
  const ga = process.env.GA_MEASUREMENT_ID && /^G-[A-Z0-9]+$/.test(process.env.GA_MEASUREMENT_ID) ? process.env.GA_MEASUREMENT_ID : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.metaDescription ?? undefined,
    image: [poster],
    datePublished: (a.publishedAt ?? updated).toISOString(),
    dateModified: updated.toISOString(),
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: `${SITE_NAME} Editorial Team`, url: absoluteUrl("/authors/plantorelocate-editorial-team/") },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: absoluteUrl("/android-chrome-512x512.png") } },
  };

  // A round close button in the top-left of every page: stories open full screen and have no close of their own.
  // Inside the site's story viewer (?player=1) the viewer has its own close button, so the story leaves its out.
  const inPlayer = new URL(req.url).searchParams.has("player");
  const closeLayer = inPlayer ? "" : `<amp-story-grid-layer template="vertical" class="top"><a class="close" href="${esc(absoluteUrl("/"))}" target="_top" aria-label="Close the story">&#x2715;</a></amp-story-grid-layer>`;

  const pages = [
    `<amp-story-page id="cover">
      <amp-story-grid-layer template="fill">${photo}</amp-story-grid-layer>
      <amp-story-grid-layer template="fill" class="shade"></amp-story-grid-layer>
      <amp-story-grid-layer template="vertical" class="pad" style="align-content:space-between">
        <div style="padding-top:44px"><span class="tag">${esc(info.title)}</span></div>
        <div><div class="bar"></div><h1>${esc(a.title)}</h1><div class="brand">${esc(SITE_NAME)} · ${esc(when)}</div></div>
      </amp-story-grid-layer>
      ${closeLayer}
    </amp-story-page>`,
    ...points.map(
      (p, i) => `<amp-story-page id="point-${i + 1}">
      <amp-story-grid-layer template="fill">${photo}</amp-story-grid-layer>
      <amp-story-grid-layer template="fill" class="dim"></amp-story-grid-layer>
      <amp-story-grid-layer template="vertical" class="pad" style="align-content:end">
        <div><p class="num">${i + 1} of ${points.length}</p><div class="bar"></div><p class="point${size(p)}" animate-in="fade-in" animate-in-duration="0.4s">${esc(p)}</p></div>
      </amp-story-grid-layer>
      ${closeLayer}
    </amp-story-page>`,
    ),
    `<amp-story-page id="read-more">
      <amp-story-grid-layer template="fill">${photo}</amp-story-grid-layer>
      <amp-story-grid-layer template="fill" class="dim"></amp-story-grid-layer>
      <amp-story-grid-layer template="vertical" class="pad end" style="align-content:center">
        <div><div class="bar"></div><h2>There's more in the full guide</h2><p>Dates, costs, sources and a step-by-step checklist, all in one place.</p><p class="date">Last updated ${esc(when)}</p>
          <div class="btns">
            <a class="btn primary" target="_top" href="${esc(guide)}?utm_source=web_story&amp;utm_medium=story">Read the full guide</a>
            <a class="btn ghost" target="_top" href="${esc(absoluteUrl("/stories/"))}">More stories</a>
          </div>
        </div>
      </amp-story-grid-layer>
      ${closeLayer}
    </amp-story-page>`,
  ];

  const html = `<!doctype html>
<html amp lang="en-US">
<head>
<meta charset="utf-8">
<title>${esc(a.title)}</title>
<link rel="canonical" href="${esc(url)}">
<meta name="viewport" content="width=device-width">
<meta name="description" content="${esc(a.metaDescription ?? a.title)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(a.title)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(poster)}">
<link rel="icon" href="/favicon.ico">
<script async src="https://cdn.ampproject.org/v0.js"></script>
<script async custom-element="amp-story" src="https://cdn.ampproject.org/v0/amp-story-1.0.js"></script>${
    ga ? `\n<script async custom-element="amp-analytics" src="https://cdn.ampproject.org/v0/amp-analytics-0.1.js"></script>` : ""
  }
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
<style amp-boilerplate>body{-webkit-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-moz-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-ms-animation:-amp-start 8s steps(1,end) 0s 1 normal both;animation:-amp-start 8s steps(1,end) 0s 1 normal both}@-webkit-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-moz-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-ms-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-o-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}</style><noscript><style amp-boilerplate>body{-webkit-animation:none;-moz-animation:none;-ms-animation:none;animation:none}</style></noscript>
<style amp-custom>${CSS}</style>
</head>
<body>
<amp-story standalone title="${esc(a.title)}" publisher="${esc(SITE_NAME)}" publisher-logo-src="${esc(absoluteUrl("/android-chrome-512x512.png"))}" poster-portrait-src="${esc(poster)}">
${pages.join("\n")}${
    ga
      ? `\n<amp-analytics type="gtag" data-credentials="include"><script type="application/json">${JSON.stringify({
          vars: { gtag_id: ga, config: { [ga]: { groups: "default" } } },
          triggers: { storyProgress: { on: "story-page-visible", vars: { event_name: "story_page_view", event_category: "web_story", event_label: a.slug } } },
        })}</script></amp-analytics>`
      : ""
  }
</amp-story>
</body>
</html>
`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=900, s-maxage=3600" } });
}
