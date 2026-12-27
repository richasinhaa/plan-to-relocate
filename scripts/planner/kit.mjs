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

/** A lucide icon as inline SVG. */
export const icon = (name, size, color, stroke = 1.6) => renderToStaticMarkup(React.createElement(icons[name], { size, color, strokeWidth: stroke }));

/** Colour and picture for each download's cover (keyed by the slug in src/lib/magnets.ts). */
export const THEMES = {
  "relocation-planner": { accent: "#ea580c", tint: "#ffedd5", icon: "MapPinned" },
  "documents-checklist": { accent: "#0369a1", tint: "#e0f2fe", icon: "FileCheck2" },
  "first-30-days-checklist": { accent: "#047857", tint: "#d1fae5", icon: "CalendarCheck2" },
  "packing-shipping-checklist": { accent: "#b45309", tint: "#fef3c7", icon: "PackageOpen" },
  "renting-abroad-checklist": { accent: "#e11d48", tint: "#ffe4e6", icon: "KeyRound" },
  "moving-with-kids-checklist": { accent: "#a21caf", tint: "#fae8ff", icon: "Backpack" },
  "moving-with-pets-checklist": { accent: "#0f766e", tint: "#ccfbf1", icon: "PawPrint" },
  "job-offer-abroad-checklist": { accent: "#4338ca", tint: "#e0e7ff", icon: "BriefcaseBusiness" },
};

/** The cover shared by every download: logo, page count, a big icon in the download's colour, the title and a card to write on. */
export function cover({ slug, kind, title, fields, pages, edition }) {
  const t = THEMES[slug] ?? THEMES["relocation-planner"];
  return `
<section class="page cover" style="--accent:${t.accent};--tint:${t.tint}">
  <div class="blob b1"></div><div class="blob b2"></div>
  <div class="cover-top">
    <img class="cover-logo" src="${logo}" alt="PlanToRelocate" />
    <span class="chip">${pages} pages</span>
  </div>
  <div class="disc">${icon(t.icon, 150, t.accent, 1.4)}</div>
  <div class="eyebrow">${kind}</div>
  <h1 class="cover-title">${title}</h1>
  <div class="card">
    <div class="fields">${fields.map((f) => `<label>${f}<div class="field"></div></label>`).join("")}</div>
  </div>
  <p class="fine">${edition} · General information only, not legal, tax, financial or immigration advice. plantorelocate.com</p>
</section>`;
}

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
.cover{background:var(--tint);display:flex;flex-direction:column;padding:.6in .7in .5in}
.cover>*{position:relative;z-index:1}
.blob{position:absolute!important;border-radius:50%;z-index:0!important}
.b1{width:7in;height:7in;right:-2.6in;top:-1.6in;background:radial-gradient(circle,#ffffffd9 0,#ffffff00 70%)}
.b2{width:5in;height:5in;left:-2in;bottom:-1.8in;background:radial-gradient(circle,#ffffffb3 0,#ffffff00 70%)}
.cover-top{display:flex;justify-content:space-between;align-items:center}
.cover-logo{height:.5in}
.chip{font-size:11pt;font-weight:800;color:#fff;background:var(--accent);border-radius:999px;padding:.07in .2in}
.disc{margin:.85in 0 0;width:2.9in;height:2.9in;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 30px 60px -28px var(--accent)}
.eyebrow{margin-top:.5in;color:var(--accent);letter-spacing:.18em;text-transform:uppercase;font-weight:800;font-size:13pt}
.cover-title{font-size:64pt;line-height:.98;margin:.12in 0 0;color:#021e39;letter-spacing:-.025em;max-width:7in}
.card{margin-top:auto;margin-bottom:.2in;background:#fff;border-radius:.22in;padding:.12in .28in .24in}
.cover .fields{margin-top:0;gap:.1in .34in}
.cover .fields label{color:#64748b;font-size:7.5pt}
.cover .field{border-color:var(--accent);border-bottom-width:1.2px;height:.3in}
.fine{font-size:7.5pt;color:#475569}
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
