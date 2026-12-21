// Builds public/downloads/plantorelocate-relocation-planner.pdf (US Letter, printable and fillable by hand).
// Run: node scripts/planner/build-planner.mjs   (needs Playwright with Chromium available to require("playwright"))
// Content is deliberately general: no figures, fees or rules that could go out of date.
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";

// Playwright is not a project dependency: use the copy installed on the machine.
const { chromium } = createRequire(import.meta.url)("playwright");

const here = new URL("./", import.meta.url);
const root = new URL("../../", import.meta.url);
const font = (f) => `data:font/woff2;base64,${readFileSync(new URL(`fonts/${f}`, here)).toString("base64")}`;
const logo = `data:image/svg+xml;base64,${readFileSync(new URL("public/brand/plantorelocate-logo-horizontal.svg", root)).toString("base64")}`;
const EDITION = "2027 edition";

const box = (t, sub = "") => `<li><span class="cb"></span><span>${t}${sub ? `<small>${sub}</small>` : ""}</span></li>`;
const list = (items) => `<ul class="checks">${items.map((i) => (Array.isArray(i) ? box(i[0], i[1]) : box(i))).join("")}</ul>`;
const lines = (n) => `<div class="lines">${'<div class="line"></div>'.repeat(n)}</div>`;
const table = (head, rows, opts = {}) =>
  `<table class="${opts.cls ?? ""}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${(Array.isArray(r) ? r : [r]).concat(Array(head.length - (Array.isArray(r) ? r.length : 1)).fill("")).map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
const page = (title, kicker, body, n) => `
<section class="page">
  <header><span class="kicker">${kicker}</span><img src="${logo}" alt="PlanToRelocate" /></header>
  <h1>${title}</h1>
  ${body}
  <footer><span>plantorelocate.com · Relocation Planner, ${EDITION}</span><span>${n}</span></footer>
</section>`;

const pages = [];
let n = 1;

// 1. Cover
pages.push(`
<section class="page cover">
  <img class="cover-logo" src="${logo}" alt="PlanToRelocate" />
  <div class="cover-main">
    <div class="eyebrow">Your World. Your Next Move.</div>
    <h1 class="cover-title">The Relocation Planner</h1>
    <p class="lede">A printable workbook to plan an international move step by step: the decision, the paperwork, the budget, the move itself and your first weeks in a new country.</p>
    <div class="fields">
      <label>Moving from<div class="field"></div></label>
      <label>Moving to<div class="field"></div></label>
      <label>Target moving date<div class="field"></div></label>
      <label>Who is moving<div class="field"></div></label>
    </div>
  </div>
  <p class="fine">${EDITION}. General information only: not legal, tax, financial or immigration advice. Rules, fees and processing times change, so always check the official government source for your destination. Free to print and share for personal use.</p>
</section>`);
n++;

// 2. How to use + contents
pages.push(page("How to use this planner", "Start here", `
<p>Moves go wrong in predictable places: a visa route that doesn't fit, a document that takes weeks to replace, a deposit nobody budgeted for. This workbook puts those in order so nothing is left to the last week.</p>
<ol class="steps">
  <li><b>Decide first.</b> Work through the decision checklist before you resign, sell or sign anything.</li>
  <li><b>Gather documents early.</b> Official copies, translations and certifications are the slowest part of most moves.</li>
  <li><b>Budget in two currencies.</b> Write costs in the currency you'll pay them in, then convert at today's rate and add a margin.</li>
  <li><b>Work backward from your moving date.</b> The timeline pages run from six months out to three months after arrival. Tick items off as you go.</li>
  <li><b>Check every rule at the source.</b> Use the official government site for your destination for visas, tax and healthcare. Write down where and when you checked.</li>
</ol>
<h2>Inside</h2>
<table class="toc"><tbody>
<tr><td>Decision checklist</td><td>3</td></tr>
<tr><td>Documents tracker</td><td>4</td></tr>
<tr><td>Relocation budget worksheet</td><td>5</td></tr>
<tr><td>Timeline: 6 months to moving week</td><td>6–7</td></tr>
<tr><td>Home comparison sheet</td><td>8</td></tr>
<tr><td>Accounts and admin: close, keep, open</td><td>9</td></tr>
<tr><td>First week and first three months</td><td>10</td></tr>
<tr><td>Key contacts and notes</td><td>11</td></tr>
</tbody></table>
<div class="tip"><b>Free online tools that pair with this planner:</b> the Relocation Budget Planner, the Salary &amp; Living-Expense Calculator and the City vs City Comparison at plantorelocate.com/tools/.</div>
`, n++));

// 3. Decision checklist
pages.push(page("Decision checklist", "Before you commit", `
<p>Answer these before you hand in notice, end a lease or sell anything. If an answer is "not sure", that is your next task.</p>
<h2>Can you legally go?</h2>
${list([
  ["I know which visa or permit route fits me", "Work, study, family, investment, remote work or citizenship. Write the official name of the route."],
  ["I meet its requirements, checked on the official government site", "Note the page and date checked."],
  ["I know the total cost and typical processing time", "Fees for each family member, medical checks, translations, biometrics."],
  ["My passport (and my family's) will stay valid long enough", "Check the destination's passport validity rule and your visa length."],
  ["I know what I can and can't do while my application is pending"],
])}
<h2>Can you afford it?</h2>
${list([
  ["I have a realistic monthly budget for the destination city", "Rent, transport, food, utilities, healthcare, childcare, taxes."],
  ["I know my take-home pay there, after tax and social contributions"],
  ["I have savings for the move itself plus at least a few months of costs"],
  ["I know what happens to my income, pension and investments at home"],
])}
<h2>Will daily life work?</h2>
${list([
  "I know how healthcare works for newcomers, and when cover starts",
  "I know how school places are allocated, if I'm moving with children",
  "I have compared at least two neighborhoods for commute and cost",
  "I know whether I can drive on my current license, and for how long",
  "I have talked through the move with everyone it affects",
])}
<div class="write"><b>My main reason for moving:</b>${lines(2)}</div>
`, n++));

// 4. Documents
pages.push(page("Documents tracker", "Start 3–6 months ahead", `
<p>Many applications need originals, certified copies, official translations or an apostille. Ask the authority that will receive each document exactly what format it needs.</p>
${table(["Document", "Who needs it", "Have original", "Certified copy", "Translation", "Apostille / legalized", "Valid until"], [
  "Passports", "Birth certificates", "Marriage / partnership certificate", "Divorce or name-change papers", "Degree certificates and transcripts",
  "Professional licenses", "Employment reference letters", "Employment contract / job offer", "Police certificates", "Medical and vaccination records",
  "Children's school records", "Driver's license and driving record", "Bank statements", "Tax returns", "Pet health and vaccination papers", "", "",
], { cls: "docs" })}
<p class="small">Keep scans of everything in two places (for example cloud storage and an encrypted drive), and carry originals in your hand luggage, never in the shipment.</p>
`, n++));

// 5. Budget
const budgetRows = [
  ["<b>Before you go</b>"], "Visa and permit fees (all family members)", "Medical checks, biometrics, police certificates", "Document certification and translation",
  "Flights / one-way travel", "Shipping or moving company", "Storage at home", "Pet relocation", "Overlap rent or mortgage at home", "Lease break or selling costs",
  ["<b>On arrival</b>"], "Temporary accommodation", "Rental deposit and first month's rent", "Agent or broker fees", "Furniture and appliances",
  "Utilities and internet setup", "Phone / SIM", "Transport pass or car", "Health insurance until public or employer cover starts", "School fees or deposits",
  ["<b>Buffer</b>"], "Emergency fund (months of living costs)", "Contingency (unexpected costs)",
];
pages.push(page("Relocation budget worksheet", "Money", `
<p>Write each cost in the currency you will pay it in. Convert at today's rate, then add a margin for exchange-rate moves.</p>
<div class="fields inline"><label>Home currency<div class="field"></div></label><label>Destination currency<div class="field"></div></label><label>Rate used / date<div class="field"></div></label></div>
${table(["Item", "Estimate", "Currency", "In home currency", "Actual", "Paid ✓"], budgetRows.map((r) => (Array.isArray(r) ? [r[0]] : [r])), { cls: "budget" })}
<div class="totals"><div><span>Total estimate</span><div class="field"></div></div><div><span>Total actual</span><div class="field"></div></div><div><span>Savings available</span><div class="field"></div></div></div>
`, n++));

// 6-7. Timeline
pages.push(page("Timeline: six to two months before", "Plan backward", `
<h2>Six months or more before</h2>
${list([
  "Confirm the visa or permit route and start the application if it can be done early",
  "Check passport validity for everyone; renew if needed",
  "Start gathering documents (see the tracker)",
  "Research neighborhoods, schools and commute times",
  "Ask your employer about relocation support, start date and payroll",
  ["Get advice on tax in both countries for the year you move", "Especially if you have investments, property, a pension or a business at home."],
])}
<h2>Three months before</h2>
${list([
  "Get at least three quotes from licensed movers, and check their registration",
  "Decide what to ship, store, sell or give away",
  "Give notice on your lease, or plan the sale or rental of your home",
  "Book temporary accommodation for your first weeks",
  "Check how to transfer prescriptions and get copies of medical records",
  "Arrange pet microchip, vaccinations and import paperwork if needed",
])}
<h2>Two months before</h2>
${list([
  "Book flights",
  "Apply for school places, if the destination lets you apply from abroad",
  "Ask your bank about international transfers and an account at the destination",
  "Check whether your driver's license can be used or exchanged",
  "Review insurance: travel, health, contents in transit",
])}
`, n++));
pages.push(page("Timeline: the last month and moving week", "Plan backward", `
<h2>One month before</h2>
${list([
  "Confirm the moving date and inventory with the mover; photograph valuables",
  "Set up mail forwarding and update your address with banks and government",
  "Arrange final utility readings and cancellations",
  "Book the first appointments you'll need on arrival (registration, ID, bank)",
  "Plan how you'll pay for the first weeks: cards that work abroad, some local cash",
])}
<h2>Two weeks before</h2>
${list([
  "Pack an arrival kit: documents, chargers, medication, a week of clothes",
  "Back up phones and computers",
  "Check your phone will work on arrival (roaming or a local eSIM)",
  "Collect references from landlords and employers",
])}
<h2>Moving week</h2>
${list([
  "Supervise packing; keep a copy of the inventory",
  "Final walk-through and meter readings at home; return keys",
  "Carry originals of all documents in hand luggage",
  "Check customs rules for anything you carry or ship (cash, food, medication)",
  "Say goodbye properly. It matters.",
])}
`, n++));

// 8. Home comparison
pages.push(page("Home comparison sheet", "Housing", `
<p>Compare up to three places side by side before you sign. View in person or by live video, and never send money before you've seen the lease and confirmed the landlord or agent is genuine.</p>
${table(["", "Option A", "Option B", "Option C"], [
  "Address / area", "Monthly rent", "Deposit and fees", "Utilities included?", "Size / bedrooms", "Lease length and notice period", "Furnished?",
  "Commute time (door to door)", "Nearest transit", "Schools nearby", "Shops, healthcare nearby", "Heating / cooling", "Noise, light, safety notes", "Landlord / agent checked?", "Overall score (1–10)",
], { cls: "compare" })}
`, n++));

// 9. Accounts
pages.push(page("Accounts and admin", "Close, keep, open", `
<div class="cols">
<div><h2>At home: close or update</h2>
${list(["Utilities and internet", "Phone contract", "Subscriptions and memberships", "Gym, clubs", "Doctor and dentist (records copied)", "Vehicle registration and insurance", "Voter registration / overseas voting", "Tax authority: address and residency status", "Pension and investment providers", "Bank: keep one account open?", "Mail forwarding", ""])}
</div>
<div><h2>At destination: open or register</h2>
${list(["Residence registration, if required", "Tax or social security number", "Bank account", "Phone number / SIM", "Health insurance or public health registration", "Doctor and dentist", "Utilities and internet", "School enrollment", "Driver's license exchange", "Emergency contacts saved", "Embassy or consulate registration", ""])}
</div>
</div>
`, n++));

// 10. First week / first months
pages.push(page("First week and first three months", "After you land", `
<h2>First week</h2>
${list([
  "Get a working phone number and data",
  "Complete any arrival registration your visa or city requires, by the deadline",
  "Start the tax or social security number application",
  "Open a bank account (or book the appointment)",
  "Learn the local emergency number and the nearest hospital",
  "Buy a transport card or set up contactless payment",
])}
<h2>First month</h2>
${list([
  "Move from temporary to long-term housing; document the condition at move-in",
  "Register with a doctor and confirm when health cover starts",
  "Enroll children in school",
  "Check payroll, tax withholding and your first payslip",
  "Set up a budget in local currency and compare it with your worksheet",
])}
<h2>First three months</h2>
${list([
  "Exchange your driver's license if required, before any deadline",
  "Start building a local credit history",
  "Review your tax position in both countries",
  "Find a community: colleagues, neighbors, clubs, other newcomers",
  "Check in on how everyone in the family is settling in",
])}
`, n++));

// 11. Contacts + notes
pages.push(page("Key contacts and notes", "Keep it in one place", `
${table(["Who", "Name", "Phone / email", "Reference number"], [
  "Employer / HR", "Immigration lawyer or adviser", "Moving company", "Landlord / agent (home)", "Landlord / agent (destination)", "Bank (home)", "Bank (destination)",
  "Health insurer", "School", "Embassy / consulate", "Emergency contact", "",
], { cls: "contacts" })}
<h2>Notes</h2>
${lines(9)}
`, n++));

const html = `<!doctype html><html lang="en-US"><head><meta charset="utf-8"><title>The Relocation Planner, PlanToRelocate</title><style>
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
</style></head><body>${pages.join("")}</body></html>`;

mkdirSync(new URL("public/downloads/", root), { recursive: true });
const out = new URL("public/downloads/plantorelocate-relocation-planner.pdf", root).pathname;
const browser = await chromium.launch();
const p = await browser.newPage();
await p.setContent(html, { waitUntil: "load" });
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: out, format: "Letter", printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log(`Wrote ${out} (${pages.length} pages)`);
