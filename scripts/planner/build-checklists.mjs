// Builds the free printable checklists in public/downloads/ and their cover images in public/downloads/covers/.
// Run: node scripts/planner/build-checklists.mjs   (needs Playwright with Chromium, like build-planner.mjs)
// The list of checklists shown on the site is src/lib/magnets.ts: keep slugs and page counts in step.
// Content is deliberately general: no figures, fees or rules that could go out of date.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { doc, lines, list, logo, page, render, root, table } from "./kit.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const EDITION = "2027 edition";

const cover = (eyebrow, title, lede, fields) => `
<section class="page cover">
  <img class="cover-logo" src="${logo}" alt="PlanToRelocate" />
  <div class="cover-main">
    <div class="eyebrow">${eyebrow}</div>
    <h1 class="cover-title">${title}</h1>
    <p class="lede">${lede}</p>
    <div class="fields">${fields.map((f) => `<label>${f}<div class="field"></div></label>`).join("")}</div>
  </div>
  <p class="fine">${EDITION}. General information only: not legal, tax, financial or immigration advice. Rules, fees and processing times change, so always check the official source for your destination. Free to print and share for personal use. More free guides and checklists at plantorelocate.com.</p>
</section>`;

const CHECKLISTS = [
  {
    slug: "documents-checklist",
    title: "Documents Checklist for Moving Abroad",
    build: (p) => [
      cover("Free checklist", "Documents Checklist", "Every document you may need before, during and after an international move, with space to track originals, copies, translations and certifications for each person.", ["Moving to", "Visa or permit route", "Who is moving", "Target date"]),
      p("Identity, travel and status", "Gather early", `
<p>Official copies and certifications are often the slowest part of a move. Start here as soon as you decide to go, and check your destination's official list for exactly what it requires.</p>
<h2>For every person moving</h2>
${list([
  ["Passport", "Check the expiry date against the visa's rules and your planned stay."],
  ["Birth certificate", "Many offices want a recently issued official copy, not an old one."],
  ["National ID card, if you have one"],
  ["Passport photos to the destination's specification"],
  ["Visa, residence permit or approval letter", "Keep the original and a digital copy."],
  ["Proof of address history", "Some applications ask where you have lived for several years."],
  ["Police or criminal record certificate, if required", "Note how recent it must be."],
  ["Health or vaccination records, if required"],
])}
<h2>Family and relationships</h2>
${list([
  ["Marriage or civil partnership certificate"],
  ["Divorce or name-change documents"],
  ["Children's birth certificates and custody documents"],
  ["Written consent from a parent who is not travelling, if needed"],
  ["Adoption papers"],
])}
`),
      p("Work, money, home and certification tracker", "Track every copy", `
<div class="cols"><div>
<h2>Work and education</h2>
${list(["Employment contract or job offer", "Reference letters", "Degree certificates and transcripts", "Professional licences and registrations", "Proof of qualifications recognised, if needed", "CV in the local format"])}
</div><div>
<h2>Money and home</h2>
${list(["Bank statements (as many months as asked)", "Payslips and tax returns", "Proof of funds for the visa, if needed", "Pension and insurance documents", "Driving licence and driving record", "Lease or property documents", "Vehicle registration and insurance"])}
</div></div>
<h2>Translations, apostilles and copies</h2>
${table(["Document", "Person", "Original", "Certified copy", "Translated", "Apostille / legalised", "Digital copy"], ["", "", "", "", "", "", "", "", ""], { cls: "docs" })}
<div class="tip"><b>Tip:</b> keep one folder of originals in your hand luggage, never in shipped boxes, and a full set of scans in secure cloud storage that a family member can reach.</div>
`),
    ],
  },
  {
    slug: "first-30-days-checklist",
    title: "First 30 Days Abroad Checklist",
    build: (p) => [
      cover("Free checklist", "Your First 30 Days Abroad", "What to sort out in your first day, week and month in a new country: registration, money, health, home and finding your feet.", ["City", "Arrival date", "Registration deadline", "Who is with you"]),
      p("Days 1 to 7", "Land well", `
<h2>Day one</h2>
${list([
  ["Get from the airport to your first night's address", "Save the address offline in the local language."],
  ["Local SIM or eSIM working"],
  ["Some local currency and a card that works without high fees"],
  ["Tell family you have arrived; share your address"],
  ["Find the nearest pharmacy, supermarket and emergency number"],
])}
<h2>First week</h2>
${list([
  ["Complete any arrival registration your visa or city requires", "Note the deadline: some are short."],
  ["Apply for a tax or social security number, if needed"],
  ["Start opening a local bank account", "Ask what documents the bank wants before you go."],
  ["Set up health insurance or register with the public system"],
  ["Collect your residence card or book the appointment"],
  ["Check your lease, deposit receipt and move-in inventory"],
  ["Meter readings photographed; utilities and internet in your name"],
  ["Learn your commute and walk your neighbourhood"],
])}
`),
      p("Weeks 2 to 4, and notes", "Settle in", `
<div class="cols"><div>
<h2>Admin</h2>
${list(["Register with a doctor and dentist", "Exchange or register your driving licence, if required", "Update your address with your home bank and tax office", "Register with your embassy, if offered", "Set up local payments and transfers", "Keep copies of every form you submit"])}
</div><div>
<h2>Life</h2>
${list(["School or childcare place confirmed", "Join one club, class or community group", "Language lessons booked", "Find a hairdresser, gym or park you like", "Plan your first call home with family", "Write down what surprised you"])}
</div></div>
<h2>Deadlines to remember</h2>
${table(["What", "Deadline", "Done"], ["Arrival registration", "Residence card", "Tax number", "Health insurance", "Driving licence exchange", ""])}
<h2>Notes</h2>
${lines(5)}
`),
    ],
  },
  {
    slug: "packing-shipping-checklist",
    title: "Packing, Shipping and Selling Checklist",
    build: (p) => [
      cover("Free checklist", "Packing, Shipping and Selling", "Decide what to ship, sell, store or carry, get fair quotes from movers, and pack so nothing important ends up in the wrong box.", ["Moving from", "Moving to", "Packing day", "Collection day"]),
      p("Decide and get quotes", "Eight weeks out", `
<h2>Ship, sell, store or carry?</h2>
<p>Go room by room. Shipping is often slow and priced by volume, so for many items selling and replacing is cheaper. Check the destination's customs rules for what you may bring.</p>
${table(["Item or room", "Ship", "Sell", "Store", "Carry", "Give away"], ["Furniture", "Kitchen", "Electricals (check voltage and plugs)", "Books and papers", "Clothes", "Sports and hobby kit", "Sentimental items", "Car or bike", ""])}
<h2>Movers and quotes</h2>
${list([
  ["Get at least three written quotes based on a survey", "In person or by video."],
  ["Compare door-to-door vs port-to-port, and what is included"],
  ["Check insurance cover and how claims work"],
  ["Ask about customs paperwork and who handles it"],
  ["Confirm transit time and delivery window in writing"],
  ["Check reviews and membership of a trade association"],
])}
`),
      p("Packing and moving week", "Pack smart", `
<div class="cols"><div>
<h2>Carry with you, never ship</h2>
${list(["Passports, visas and the documents folder", "Medicines and prescriptions", "Laptop, phone, chargers and adapters", "Jewellery and valuables", "Keys for your new home", "Clothes for the first weeks", "Children's comfort items"])}
</div><div>
<h2>Packing</h2>
${list(["Label every box: room, contents, number", "Keep a numbered inventory with photos", "Photograph electronics before unplugging", "Pack a first-night box", "Defrost and clean the fridge", "Empty fuel from tools and equipment", "Check nothing is prohibited at customs"])}
</div></div>
<h2>Box inventory</h2>
${table(["Box no.", "Room", "Contents", "Value", "Arrived"], ["", "", "", "", "", "", "", ""])}
`),
    ],
  },
  {
    slug: "renting-abroad-checklist",
    title: "Renting Abroad Checklist",
    build: (p) => [
      cover("Free checklist", "Renting Abroad", "Find a rental, avoid common scams, check the home properly at the viewing and understand the lease before you sign or pay anything.", ["City", "Budget per month", "Move-in date", "Areas to look"]),
      p("Searching and viewing", "Before you pay", `
<h2>Avoid scams</h2>
${list([
  ["Never pay a deposit for a home nobody has shown you", "In person, or on a live video call by someone you can verify."],
  ["Check the landlord or agent is who they say they are"],
  ["Be wary of prices far below similar homes nearby"],
  ["Pay through traceable methods and get receipts"],
  ["Search the address and the landlord's name online"],
])}
<h2>At the viewing</h2>
${list([
  ["Damp, mould or bad smells", "Look in corners, behind furniture and under sinks."],
  ["Water pressure, hot water and heating or cooling work"],
  ["Windows lock; doors and locks are secure"],
  ["Phone signal and internet options"],
  ["Noise at the time of day you'll be home"],
  ["Commute, shops, schools and transport nearby"],
  ["What furniture and appliances stay"],
  ["Ask who other tenants or neighbours are"],
])}
`),
      p("The lease and moving in", "Sign with care", `
<div class="cols"><div>
<h2>Read the lease for</h2>
${list(["Length and notice period", "Rent, when it rises and by how much", "Deposit amount and where it is held", "Which bills are included", "Repairs: who pays for what", "Rules on pets, guests and subletting", "Break clause if your job changes", "A translation if it isn't in your language"])}
</div><div>
<h2>Moving in</h2>
${list(["Inventory and condition report, signed", "Photos and video of every room, dated", "Meter readings recorded", "Keys counted and noted", "Deposit receipt kept", "Contents insurance arranged", "Emergency contact for repairs saved"])}
</div></div>
<h2>Compare homes</h2>
${table(["", "Home 1", "Home 2", "Home 3"], ["Address", "Rent", "Deposit", "Bills included", "Commute", "Condition", "Gut feeling"], { cls: "compare" })}
`),
    ],
  },
  {
    slug: "moving-with-kids-checklist",
    title: "Moving Abroad with Kids Checklist",
    build: (p) => [
      cover("Free checklist", "Moving Abroad with Kids", "Schools, documents, health and the emotional side of moving children to a new country, from first conversation to first term.", ["Children's names and ages", "Moving to", "School start date", "Moving date"]),
      p("Planning and schools", "Months before", `
<h2>Talk it through</h2>
${list([
  ["Tell children early, in a way that fits their age"],
  ["Involve them: maps, photos, videos of the new city"],
  ["Plan how they'll stay in touch with friends and family"],
  ["Keep routines steady through the move"],
])}
<h2>Schools and childcare</h2>
${list([
  ["Compare local state, international and bilingual schools"],
  ["Check admission deadlines and waiting lists", "Some fill a year ahead."],
  ["Request school records, reports and teacher letters"],
  ["Ask about language support for new arrivals"],
  ["Understand term dates and school hours"],
  ["Check catchment areas before choosing a home"],
  ["Arrange childcare for the first weeks"],
])}
<h2>Documents for each child</h2>
${list(["Passport and visa", "Birth certificate (official copy)", "Vaccination records", "Medical and dental records", "Consent letter from a parent not travelling, if needed", "Custody documents, if relevant"])}
`),
      p("Travel day and first term", "Settle in together", `
<div class="cols"><div>
<h2>Travel day</h2>
${list(["Comfort toy and favourite snacks in hand luggage", "Downloads and headphones charged", "Medicines and a change of clothes", "Documents for every child in one folder", "A simple plan for the first evening"])}
</div><div>
<h2>First weeks</h2>
${list(["Register with a doctor or paediatrician", "Visit the school before the first day", "Find playgrounds, libraries and activities", "Meet other parents", "Keep one tradition from home", "Watch for signs a child is struggling"])}
</div></div>
<h2>School options</h2>
${table(["", "School 1", "School 2", "School 3"], ["Name", "Type and language", "Fees", "Distance", "Places available", "Deadline", "Visit date"], { cls: "compare" })}
<h2>Notes</h2>
${lines(3)}
`),
    ],
  },
  {
    slug: "moving-with-pets-checklist",
    title: "Moving Abroad with Pets Checklist",
    build: (p) => [
      cover("Free checklist", "Moving Abroad with Pets", "Microchips, vaccinations, health certificates, travel and arrival: the steps to bring a dog, cat or other pet to a new country without surprises.", ["Pet's name and breed", "Moving to", "Travel date", "Vet's phone"]),
      p("Rules and paperwork", "Start early", `
<p>Pet import rules depend on the country you are leaving, the destination, the animal and sometimes the breed. Some steps must happen in a set order with waiting periods, so check the destination's official rules months ahead.</p>
<h2>Check the rules</h2>
${list([
  ["Read the destination's official pet import page", "Note where and when you checked."],
  ["Check whether your pet's breed is restricted"],
  ["Check whether quarantine applies"],
  ["Ask the airline about its pet policy and approved crates"],
  ["Ask your vet for the timeline that fits your travel date"],
])}
<h2>Health and paperwork</h2>
${list([
  ["Microchip of the required standard", "Usually before the rabies vaccination."],
  ["Rabies vaccination and any waiting period"],
  ["Blood test, if required"],
  ["Other required vaccinations and parasite treatments"],
  ["Official health certificate within the allowed window"],
  ["Import permit, if required"],
  ["Copies of all records, translated if needed"],
])}
`),
      p("Travel and arrival", "On the move", `
<div class="cols"><div>
<h2>Before travel</h2>
${list(["Crate bought early; pet used to it", "Booking confirmed with the airline", "Food, water bowl and lead packed", "Ask the vet about travel calming advice", "Label the crate with your details", "Recent photo of your pet saved"])}
</div><div>
<h2>On arrival</h2>
${list(["Clear any border or customs check", "Register the pet locally, if required", "Find a local vet", "Update the microchip contact details", "Check local rules on leads and licences", "Pet-proof the new home"])}
</div></div>
<h2>Timeline</h2>
${table(["Step", "Date done", "Valid until", "Document"], ["Microchip", "Rabies vaccination", "Blood test", "Parasite treatment", "Health certificate", "Import permit", ""])}
`),
    ],
  },
  {
    slug: "job-offer-abroad-checklist",
    title: "Job Offer Abroad Checklist",
    build: (p) => [
      cover("Free checklist", "Job Offer Abroad", "The questions to ask before you accept a job in another country: salary after tax and living costs, the relocation package, visa support and the contract.", ["Employer", "City", "Offer deadline", "Start date"]),
      p("Is the salary enough?", "Do the maths", `
<h2>Money questions</h2>
${list([
  ["Is the salary quoted before or after tax?", "Ask for an estimate of take-home pay."],
  ["What deductions apply: social security, pension, health?"],
  ["How often is it paid, and in which currency?"],
  ["What does a typical home near the office cost to rent?"],
  ["What will your monthly living costs be?"],
  ["Are bonuses, shares or allowances guaranteed?"],
  ["How do pay reviews work?"],
])}
<h2>Monthly budget check</h2>
${table(["", "Amount"], ["Take-home pay", "Rent", "Bills and internet", "Transport", "Food", "Childcare or school", "Health insurance", "Savings", "Left over"], { cls: "budget" })}
<div class="tip"><b>Free tool:</b> the Salary &amp; Living-Expense Calculator at plantorelocate.com/tools/ shows what an offer leaves you each month.</div>
`),
      p("Package, visa and contract", "Before you sign", `
<div class="cols"><div>
<h2>Relocation package</h2>
${list(["Flights for you and your family", "Shipping of belongings", "Temporary housing, and for how long", "Help finding a home and school", "Visa and legal fees paid", "Tax advice", "Language lessons", "What you repay if you leave early"])}
</div><div>
<h2>Visa and contract</h2>
${list(["Who sponsors the visa, and when it starts", "Can your partner work?", "Probation period and notice", "Working hours, holidays and remote work", "Which country's law applies", "Health insurance included", "Pension: can you transfer it?", "Get the offer in writing"])}
</div></div>
<h2>Compare offers</h2>
${table(["", "Offer 1", "Offer 2"], ["Employer and city", "Salary", "Take-home estimate", "Rent estimate", "Package", "Visa support", "Start date"], { cls: "compare" })}
`),
    ],
  },
];

mkdirSync(new URL("public/downloads/covers/", root), { recursive: true });
const browser = await chromium.launch();
for (const c of CHECKLISTS) {
  let n = 2;
  const p = (title, kicker, body) => page(title, kicker, body, n++, `plantorelocate.com · ${c.title}, ${EDITION}`);
  const pages = c.build(p);
  const out = new URL(`public/downloads/plantorelocate-${c.slug}.pdf`, root).pathname;
  await render(browser, doc(`${c.title}, PlanToRelocate`, pages), out, new URL(`public/downloads/covers/${c.slug}.webp`, root).pathname);
  console.log(`Wrote ${out} (${pages.length} pages)`);
}
await browser.close();
