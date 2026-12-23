// Shared look for the printable PDFs: fonts, logo, helpers and CSS (US Letter, prints fine on A4).
import { readFileSync } from "node:fs";

const here = new URL("./", import.meta.url);
export const root = new URL("../../", import.meta.url);
const font = (f) => `data:font/woff2;base64,${readFileSync(new URL(`fonts/${f}`, here)).toString("base64")}`;
export const logo = `data:image/svg+xml;base64,${readFileSync(new URL("public/brand/plantorelocate-logo-horizontal.svg", root)).toString("base64")}`;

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
.cover{background:linear-gradient(160deg,#021e39 0%,#0b2a4a 55%,#3a1d0e 100%);color:#fff;display:flex;flex-direction:column}
.cover-logo{height:.5in;align-self:flex-start;background:#fff;padding:.08in .16in;border-radius:999px}
.cover-main{margin-top:1.6in}
.eyebrow{color:#fb923c;letter-spacing:.16em;text-transform:uppercase;font-weight:700;font-size:10pt}
.cover-title{font-size:46pt;margin:.15in 0 .2in;color:#fff}
.lede{font-size:13pt;color:#cbd5e1;max-width:5.6in}
.cover .fields{margin-top:.6in}
.cover .fields label{color:#94a3b8}
.cover .field{border-color:#fb923c}
.fine{margin-top:auto;font-size:8pt;color:#94a3b8}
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
