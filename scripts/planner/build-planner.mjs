// Builds public/downloads/plantorelocate-relocation-planner.pdf (US Letter, printable and fillable by hand).
// Run: node scripts/planner/build-planner.mjs   (needs Playwright with Chromium available to require("playwright"))
// Content is deliberately general: no figures, fees or rules that could go out of date.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { doc, lines, list, logo, page as kitPage, render, root, table } from "./kit.mjs";

// Playwright is not a project dependency: use the copy installed on the machine.
const { chromium } = createRequire(import.meta.url)("playwright");
const EDITION = "2027 edition";

const page = (title, kicker, body, n) => kitPage(title, kicker, body, n, `plantorelocate.com · Relocation Planner, ${EDITION}`);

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

const html = doc("The Relocation Planner, PlanToRelocate", pages);

mkdirSync(new URL("public/downloads/covers/", root), { recursive: true });
const out = new URL("public/downloads/plantorelocate-relocation-planner.pdf", root).pathname;
const browser = await chromium.launch();
await render(browser, html, out, new URL("public/downloads/covers/relocation-planner.webp", root).pathname);
await browser.close();
console.log(`Wrote ${out} (${pages.length} pages)`);
