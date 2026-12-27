// Shared look for the printable PDFs: fonts, logo, helpers and CSS (US Letter, prints fine on A4).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const here = new URL("./", import.meta.url);
export const root = new URL("../../", import.meta.url);
const font = (f) => `data:font/woff2;base64,${readFileSync(new URL(`fonts/${f}`, here)).toString("base64")}`;
export const logo = `data:image/svg+xml;base64,${readFileSync(new URL("public/brand/plantorelocate-logo-horizontal.svg", root)).toString("base64")}`;

const req = createRequire(new URL("package.json", root));
const React = req("react");
const { renderToStaticMarkup } = req("react-dom/server");
const icons = req("lucide-react");
export const emblem = `data:image/svg+xml;base64,${readFileSync(new URL("public/brand/plantorelocate-emblem.svg", root)).toString("base64")}`;

/** A lucide icon as inline SVG. */
export const icon = (name, size, color, stroke = 1.6) => renderToStaticMarkup(React.createElement(icons[name], { size, color, strokeWidth: stroke }));

/** Colour and picture for each download's cover (keyed by the slug in src/lib/magnets.ts). */
export const THEMES = {
  "relocation-planner": { accent: "#ea580c", tint: "#ffedd5", icon: "MapPinned", stages: [0, 1, 2, 3] },
  "documents-checklist": { accent: "#0369a1", tint: "#e0f2fe", icon: "FileCheck2", stages: [0, 1] },
  "first-30-days-checklist": { accent: "#047857", tint: "#d1fae5", icon: "CalendarCheck2", stages: [3] },
  "packing-shipping-checklist": { accent: "#b45309", tint: "#fef3c7", icon: "PackageOpen", stages: [1, 2] },
  "renting-abroad-checklist": { accent: "#6d28d9", tint: "#ede9fe", icon: "KeyRound", stages: [1, 3] },
  "moving-with-kids-checklist": { accent: "#be185d", tint: "#fce7f3", icon: "Backpack", stages: [0, 1, 2, 3] },
  "moving-with-pets-checklist": { accent: "#0f766e", tint: "#ccfbf1", icon: "PawPrint", stages: [1, 2] },
  "job-offer-abroad-checklist": { accent: "#4338ca", tint: "#e0e7ff", icon: "BriefcaseBusiness", stages: [0] },
};

/**
 * The light cover page shared by every download: logo and page count, a big picture in the download's own colour
 * on a dotted flight path, the title, what's inside, and a card to write the reader's own move details on.
 */
const STAGES = [["Plan", "Compass"], ["Prepare", "ClipboardList"], ["Move", "Plane"], ["Build a life", "Sprout"]];

export function cover({ slug, kind, title, lede, fields, inside, pages, edition }) {
  const t = THEMES[slug] ?? THEMES["relocation-planner"];
  const plane = icon("Plane", 26, t.accent, 1.8);
  return `
<section class="page cover" style="--accent:${t.accent};--tint:${t.tint}">
  <div class="cover-bg"></div>
  <svg class="route" viewBox="0 0 816 520" preserveAspectRatio="none" aria-hidden="true">
    <path d="M-20 470 C 180 380, 260 120, 520 150 S 780 60, 840 20" fill="none" stroke="${t.accent}" stroke-opacity=".35" stroke-width="2.2" stroke-dasharray="2 9" stroke-linecap="round"/>
  </svg>
  <span class="plane">${plane}</span>
  <div class="cover-top">
    <img class="cover-logo" src="${logo}" alt="PlanToRelocate" />
    <span class="chip">${kind} · ${pages} pages</span>
  </div>
  <div class="art">
    <div class="ring r3"></div><div class="ring r2"></div>
    <div class="disc">${icon(t.icon, 92, t.accent, 1.5)}</div>
  </div>
  <div class="cover-main">
    <div class="eyebrow"><span></span>${kind} · ${edition}</div>
    <h1 class="cover-title">${title}</h1>
    <p class="lede">${lede}</p>
    ${inside.length ? `<div class="inside"><b>Inside</b>${inside.map((x) => `<span>${x}</span>`).join("")}</div>` : ""}
  </div>
  <div class="journey">
    ${STAGES.map(([name, ic], i) => {
      const on = t.stages.includes(i);
      return `<div class="stage${on ? " on" : ""}"><span class="ic">${icon(ic, 20, on ? "#fff" : "#94a3b8", 1.8)}</span><span><small>Stage ${i + 1}</small>${name}</span></div>`;
    }).join('<span class="arrow"></span>')}
  </div>
  <div class="card">
    <div class="card-head"><img src="${emblem}" alt="" /> Your move</div>
    <div class="fields">${fields.map((f) => `<label>${f}<div class="field"></div></label>`).join("")}</div>
  </div>
  <p class="fine">General information only: not legal, tax, financial or immigration advice. Rules, fees and processing times change, so always check the official source for your destination. Print and share for personal use. More guides and checklists at plantorelocate.com.</p>
</section>`;
}

/** Section titles of the pages after the cover, for the cover's "Inside" line. */
export const titlesOf = (pages) => pages.map((h) => /<h1>([^<]+)<\/h1>/.exec(h)?.[1]).filter(Boolean);

export const box = (t, sub = "") => `<li><span class="cb"></span><span>${t}${sub ? `<small>${sub}</small>` : ""}</span></li>`;
export const list = (items) => `<ul class="checks">${items.map((i) => (Array.isArray(i) ? box(i[0], i[1]) : box(i))).join("")}</ul>`;
export const lines = (n) => `<div class="lines">${'<div class="line"></div>'.repeat(n)}</div>`;
export const table = (head, rows, opts = {}) =>
  `<table class="${opts.cls ?? ""}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${(Array.isArray(r) ? r : [r]).concat(Array(head.length - (Array.isArray(r) ? r.length : 1)).fill("")).map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
export const page = (title, kicker, body, n, footer) => `
<section class="page">
  <header><span class="kicker">${kicker}</span><img src="${logo}" alt="PlanToRelocate" /></header>
  <h1>${title}</h1>
  ${body}
  <footer><span>${footer}</span><span>${n}</span></footer>
</section>`;

export const css = `
@font-face{font-family:Inter;src:url(${font("inter-latin.woff2")}) format("woff2");font-weight:100 900}
@font-face{font-family:Bricolage;src:url(${font("bricolage-latin.woff2")}) format("woff2");font-weight:200 800}
@page{size:Letter;margin:0}
*{box-sizing:border-box}
body{margin:0;font-family:Inter,sans-serif;color:#0b2239;font-size:10.5pt;line-height:1.45}
.page{width:8.5in;height:11in;padding:.6in .65in .75in;position:relative;page-break-after:always;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:center;margin-bottom:.18in}
header img{height:.34in}
.kicker{font-size:8pt;letter-spacing:.14em;text-transform:uppercase;color:#ea580c;font-weight:700}
h1{font-family:Bricolage,Inter,sans-serif;font-size:25pt;line-height:1.05;margin:0 0 .14in;letter-spacing:-.01em}
h2{font-family:Bricolage,Inter,sans-serif;font-size:13pt;margin:.2in 0 .06in;color:#021e39}
p{margin:0 0 .1in}
footer{position:absolute;left:.65in;right:.65in;bottom:.4in;display:flex;justify-content:space-between;font-size:7.5pt;color:#64748b;border-top:1px solid #e2e8f0;padding-top:.08in}
ul.checks{list-style:none;margin:0;padding:0}
ul.checks li{display:flex;gap:.12in;padding:.045in 0;border-bottom:1px dotted #cbd5e1;break-inside:avoid}
.cb{flex:none;width:.15in;height:.15in;border:1.4px solid #0b2239;border-radius:3px;margin-top:.02in}
ul.checks small{display:block;color:#64748b;font-size:8.5pt}
table{width:100%;border-collapse:collapse;font-size:8.8pt;margin:.06in 0 .1in}
th{background:#021e39;color:#fff;text-align:left;font-weight:600;padding:.05in .06in;font-size:8pt}
td{border:1px solid #cbd5e1;padding:.05in .06in;height:.27in;vertical-align:top}
table.docs td:first-child{width:28%}
table.budget td:first-child{width:42%}
table.compare td:first-child{width:28%;font-weight:600;background:#f8fafc}
table.compare td{height:.38in}
table.contacts td{height:.36in}
table.toc td{border:none;border-bottom:1px dotted #cbd5e1;height:auto;padding:.06in 0;font-size:10.5pt}
table.toc td:last-child{text-align:right;color:#64748b}
.lines .line{border-bottom:1px solid #cbd5e1;height:.33in}
.write{margin-top:.16in}
.fields{display:grid;grid-template-columns:1fr 1fr;gap:.16in .3in;margin-top:.3in}
.fields.inline{grid-template-columns:1fr 1fr 1fr;margin:.06in 0 .1in}
.fields label{font-size:8.5pt;text-transform:uppercase;letter-spacing:.08em;color:#475569;font-weight:600}
.field{border-bottom:1.4px solid #0b2239;height:.32in}
.totals{display:grid;grid-template-columns:1fr 1fr 1fr;gap:.3in;margin-top:.08in;font-weight:600;font-size:9pt}
.steps{padding-left:.22in}.steps li{margin:.07in 0}
.tip{margin-top:.25in;background:#fff7ed;border-left:4px solid #f97316;padding:.12in .16in;border-radius:6px;font-size:9.5pt}
.small{font-size:8.5pt;color:#64748b}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:.35in}
.cover{background:#fffaf4;display:flex;flex-direction:column;padding:.55in .65in .5in}
.cover-bg{position:absolute;inset:0;z-index:0;background:
  radial-gradient(circle at 86% 22%,var(--tint) 0,transparent 46%),
  radial-gradient(circle at 0% 100%,var(--tint) 0,transparent 40%),
  radial-gradient(circle at 10% 30%,#e0f2fe 0,transparent 30%),
  radial-gradient(circle,#0b223922 1px,transparent 1.4px) 0 0/.22in .22in}
.cover>*{position:relative;z-index:1}
.route{position:absolute!important;left:0;top:0;width:8.5in;height:5.4in;z-index:0!important}
.plane{position:absolute!important;left:5.1in;top:1.42in;transform:rotate(-12deg)}
.cover-top{display:flex;justify-content:space-between;align-items:center}
.cover-logo{height:.46in}
.chip{font-size:8.5pt;font-weight:700;letter-spacing:.04em;color:var(--accent);background:#fff;border:1.2px solid var(--accent);border-radius:999px;padding:.05in .14in}
.art{position:absolute!important;right:.55in;top:1.55in;width:2.5in;height:2.5in}
.art .disc{position:absolute;inset:.45in;border-radius:50%;background:linear-gradient(150deg,#fff,var(--tint));box-shadow:0 18px 40px -18px var(--accent),inset 0 0 0 1.5px #fff;display:flex;align-items:center;justify-content:center}
.art .ring{position:absolute;border-radius:50%;border:1.5px dashed var(--accent);opacity:.28}
.art .r2{inset:.2in}.art .r3{inset:-.05in;border-style:solid;opacity:.1}
.cover-main{margin-top:1.45in;max-width:4.75in}
.eyebrow{color:var(--accent);letter-spacing:.16em;text-transform:uppercase;font-weight:700;font-size:9pt;display:flex;align-items:center;gap:.1in}
.eyebrow span{width:.35in;height:2.5px;border-radius:2px;background:var(--accent)}
.cover-title{font-size:44pt;line-height:1.02;margin:.14in 0 .18in;color:#021e39;letter-spacing:-.02em}
.lede{font-size:12.5pt;line-height:1.5;color:#334155}
.inside{margin-top:.22in;display:flex;flex-wrap:wrap;gap:.06in;align-items:center;font-size:8.5pt}
.inside b{font-size:7.5pt;letter-spacing:.14em;text-transform:uppercase;color:#64748b;margin-right:.04in}
.inside span{background:#fff;border:1px solid #e2e8f0;border-radius:999px;padding:.03in .11in;color:#0b2239;font-weight:600}
.journey{margin-top:auto;display:flex;align-items:center;gap:.08in;margin-bottom:.22in}
.stage{flex:1;display:flex;align-items:center;gap:.08in;background:#ffffffcc;border:1px solid #e2e8f0;border-radius:.14in;padding:.09in .1in;font-weight:700;font-size:9.5pt;color:#94a3b8}
.stage small{display:block;font-size:6.5pt;letter-spacing:.12em;text-transform:uppercase;font-weight:700;color:#cbd5e1}
.stage .ic{flex:none;width:.36in;height:.36in;border-radius:50%;background:#f1f5f9;display:flex;align-items:center;justify-content:center}
.stage.on{border-color:var(--accent);color:#021e39;background:#fff;box-shadow:0 10px 24px -16px var(--accent)}
.stage.on small{color:var(--accent)}
.stage.on .ic{background:var(--accent)}
.arrow{flex:none;width:.12in;height:1.5px;background:#cbd5e1}
.card{margin-bottom:.22in;background:#fff;border:1px solid #f1e4d6;border-radius:.2in;padding:.2in .26in .24in;box-shadow:0 20px 44px -30px #021e39}
.card-head{display:flex;align-items:center;gap:.08in;font-family:Bricolage,Inter,sans-serif;font-weight:700;font-size:12pt;color:#021e39}
.card-head img{height:.26in}
.cover .fields{margin-top:.12in;gap:.14in .32in}
.cover .fields label{color:#64748b;font-size:7.5pt}
.cover .field{border-color:var(--accent);border-bottom-width:1.2px;height:.3in}
.fine{font-size:7.3pt;color:#64748b;line-height:1.4}
`;

export const doc = (title, pages) =>
  `<!doctype html><html lang="en-US"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head><body>${pages.join("")}</body></html>`;

/** Renders the HTML to a PDF and, if asked, a small cover image of page 1 (for the site's download cards). */
export async function render(browser, html, pdfPath, coverPath) {
  const p = await browser.newPage({ viewport: { width: 816, height: 1056 } });
  await p.setContent(html, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: pdfPath, format: "Letter", printBackground: true, preferCSSPageSize: true });
  if (coverPath) {
    const png = await p.locator(".page").first().screenshot({ type: "png" });
    const { default: sharp } = await import("sharp");
    await sharp(png).resize(360).webp({ quality: 82 }).toFile(coverPath);
  }
  await p.close();
}
