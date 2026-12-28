// Trust and policy pages. Visitors reach us through the contact form at /contact/; no email address is shown publicly.
export type StaticPage = { slug: string; title: string; description: string; updated: string; body: string; ads: boolean };

export const STATIC_PAGES: StaticPage[] = [
  {
    slug: "about",
    title: "About PlanToRelocate",
    description: "Who we are, what we publish and how we keep our information accurate and independent.",
    updated: "2026-12-21",
    ads: true,
    body: `
PlanToRelocate helps people make better-informed decisions about where to live, work and build their future. We publish city and country guides, cost-of-living data and practical planning tools for anyone thinking about a move, whether that is to a new country or a new city.

## What we do

- **Cost-of-living data with sources.** Every figure we publish shows where it came from, the period it refers to and when we checked it. Official statistics are clearly separated from estimates.
- **Planning tools.** Our calculators show their assumptions, so you can see exactly how a result was reached and change anything that does not fit your situation.
- **Guides written for decisions.** We aim to answer the questions people actually face: can I afford it, what will daily life be like, and what do I need to plan for?

## What we don't do

- We don't give individual financial, tax, legal or immigration advice. For decisions that depend on your circumstances, speak to a qualified professional and check official government sources.
- We don't sell your personal data, let anyone pay to change what our guides say, or publish paid content disguised as editorial.

## Contact

Write to us using our [contact form](/contact/). We read every message.
`,
  },
  {
    slug: "contact",
    title: "Contact us",
    description: "How to reach the PlanToRelocate team for questions, corrections and privacy requests.",
    updated: "2026-12-21",
    ads: false,
    body: `
Use the form to send us a message. Choose the topic that fits best:

- **Correction:** if you think something we published is wrong or out of date. Include the page link and, if you can, a source. See our [corrections policy](/corrections/).
- **Privacy request:** to access or delete personal data. See our [privacy policy](/privacy-policy/).
- **Editorial:** questions about our guides, data or methodology.
- **Advertising:** questions about ads on the site.
- **Listing request:** to have a licensed relocation business considered for our [services directory](/services/). Include your company name, the countries you serve and your licence or registration number.
- **General:** anything else.

We aim to reply within five working days.

We can't give personal advice on visas, immigration, tax or finances. For those, please contact the relevant government department or a qualified professional.
`,
  },
  {
    slug: "methodology",
    title: "Methodology: how we research our data",
    description: "Where our cost-of-living figures come from, how we check them, and how our calculators work.",
    updated: "2026-12-21",
    ads: true,
    body: `
This page explains where our numbers come from and how our tools use them.

## Sources we use

We rank sources in this order:

1. **Official statistics**: national statistics offices, central banks, government departments, and intergovernmental bodies such as the World Bank, OECD and the United Nations.
2. **Reputable third-party data**: established research organisations and datasets with a published method.
3. **Our own research**: documented price checks, used only where no suitable official or third-party source exists.

Every figure on the site is labelled **Official**, **Estimate** (third-party) or **Own research**, so you can judge how much weight to give it.

## What each figure shows

For every number we publish, we record:

- the value, currency and unit (for example, "per month")
- the source and a link to it
- the **reference period** the figure describes (for example, Q3 2026)
- the date we retrieved it
- notes on the method, where relevant

## Verification

A figure is only shown on the site once it has been checked against its source. Until then it stays in our internal dataset. If we don't have a verified figure, we say "not available" rather than estimate one.

## Comparability

Prices for the same item can be measured differently in different countries. We define each item precisely (for example, "Rent: 1-bedroom apartment, city centre, monthly") and only compare items with the same definition. Where definitions differ, we say so.

## Currency conversion

When we convert between currencies, we use the exchange rates recorded in our system and show the rate date. Converted amounts are approximate and marked with "≈".

## How our calculators work

Our calculators run in your browser and use only the numbers you enter plus, where offered, our verified figures. Each tool explains its formula on the page. They don't calculate tax: we ask for take-home pay because tax rules vary widely and change often.

## Updates

Data pages are reviewed at least every three months and guides at least every six months. Pages that mention immigration rules are reviewed monthly. Each page shows when it was last updated.

## Spotted an error?

Use our [contact form](/contact/?topic=Correction) and choose **Correction**. We correct errors quickly and log significant changes on our [corrections page](/corrections/).
`,
  },
  {
    slug: "editorial-policy",
    title: "Editorial policy",
    description: "The standards behind everything PlanToRelocate publishes: independence, accuracy, sourcing and transparency.",
    updated: "2026-12-21",
    ads: false,
    body: `
## Our purpose

We publish information to help people make decisions about where to live and how to plan a move. Every article should help a reader make a better-informed decision.

## Independence

- Editorial decisions are made by PlanToRelocate alone.
- We do not accept payment for coverage in our guides, or to change what they say.
- Affiliate links and paid listings are always labelled, carry \`rel="sponsored"\`, and are kept out of the facts and figures we report. See [how we make money](/how-we-make-money/).
- Advertising is served by Google AdSense. Advertisers do not see or influence our content before publication. Ads are labelled "Advertisement" and kept visually separate from editorial content.

## Accuracy and sourcing

- We prefer official sources and link to them.
- Statistics and prices are always dated.
- We distinguish official statistics from third-party estimates.
- Immigration and visa information is summarised from official government websites, linked, dated and carries a reminder to check the official source.
- Every article goes through our [fact-checking process](/fact-checking-policy/) before publication.

## Authorship

Articles carry the name of the person who wrote them and the person who reviewed them. Author profiles explain their background and areas of focus.

## Use of AI tools

We may use software tools, including AI tools, to help with research, drafting or editing. A named person is responsible for every published article, checks every fact and source, and adds the judgement and experience that make it useful. We don't publish automatically generated pages.

## Advice

Our content is general information. It is not financial, tax, legal or immigration advice. Where a decision depends on your circumstances, we recommend speaking to a qualified professional.

## Updates and corrections

We review content on a fixed schedule and update it when information changes. See our [corrections policy](/corrections/).

## Contact

Questions about this policy: use our [contact form](/contact/).
`,
  },
  {
    slug: "fact-checking-policy",
    title: "Fact-checking policy",
    description: "How every article and figure is checked before it is published on PlanToRelocate.",
    updated: "2026-12-21",
    ads: false,
    body: `
Before anything is published, it goes through these steps:

1. **Sourcing.** The writer lists a source for every factual claim, statistic and price. Official sources are used wherever they exist.
2. **Verification.** As a separate step from writing, each claim is checked again against its source: dates, units and calculations are confirmed, and anything that cannot be confirmed is corrected or removed.
3. **Data verification.** Figures in our cost dataset are only shown publicly after they have been individually verified.
4. **Immigration content.** Anything about visas or residency is checked against the official government website on the day of review and linked so readers can confirm it.
5. **Sign-off.** A page is published only after verification is complete. It then shows its byline and when it was last updated.

## After publication

- Every page has a review date. When it arrives, the page is checked again and updated if needed.
- "Last updated" changes only when we make a substantive change to the information, not for typo fixes.
- Errors are corrected promptly. Significant corrections are noted on the page and on our [corrections page](/corrections/).

To report a possible error, use our [contact form](/contact/?topic=Correction) and include the page link.
`,
  },
  {
    slug: "corrections",
    title: "Corrections",
    description: "How to report an error and how PlanToRelocate corrects published information.",
    updated: "2026-12-21",
    ads: false,
    body: `
We work hard to get things right, and we fix things quickly when we don't.

## How to report an error

Use our [contact form](/contact/?topic=Correction), choose **Correction** and include:

- the link to the page
- what you think is wrong
- a source, if you have one

## What we do

- We check every report against the original source, usually within five working days.
- If we made a mistake, we correct the page. For significant corrections (for example, a wrong figure or an outdated rule), we add a note at the end of the page saying what changed and when.
- If information has simply changed since publication, we update the page and its "Last updated" date.

## Corrections log

No corrections have been logged yet. Significant corrections will be listed here with the date and the page affected.
`,
  },
  {
    slug: "privacy-policy",
    title: "Privacy policy",
    description: "What personal data PlanToRelocate collects, why, and the choices you have.",
    updated: "2026-12-28",
    ads: false,
    body: `
This policy explains how PlanToRelocate ("we", "us") handles personal data when you use plantorelocate.com.

## Who we are

PlanToRelocate is responsible for this website. You can contact us about privacy through our [contact form](/contact/?topic=Privacy%20request).

## What we collect

- **Messages you send us.** If you use our contact form, we keep your name, email address, message and any page link you add so we can reply. To limit spam, we also store a one-way scrambled (hashed) version of your IP address, which cannot be turned back into the address.
- **Help requests.** If you use a "Get help with your move" form, we keep your name, email address, any phone number you add, where you are moving from and to, when, who is moving, the services you need, your notes, which boxes you ticked and the page you sent it from, plus a hashed version of your IP address (to limit spam). We use this to reply to you. If you tick the box that allows it, we pass your request to up to three providers we have checked for your move, so they can contact you, and we may receive a referral fee from them. We never share it without that permission.
- **Email updates.** If you sign up for updates, we keep your email address, the destination you chose (if any) and the page you signed up on, and we email you new guides and checklists. You can unsubscribe at any time.
- **Comments.** If you comment on a guide, we keep the name you choose to show, your comment and a hashed version of your IP address (to limit spam). We don't ask for your email address. Comments are published only after we review them, and approved comments are public. To have your comment removed, use our [contact form](/contact/?topic=Privacy%20request) and include the page link.
- **Likes.** If you mark a guide as helpful, we set a cookie (\`ptr_vid\`) holding a random ID so the site remembers your like and counts each browser once. We store only a hashed version of that ID, and it isn't linked to anything else about you.
- **Security check on forms.** Our forms and comment box use Cloudflare Turnstile to tell people from automated spam. When you open a form, Cloudflare checks signals from your browser (such as browser and device characteristics and your IP address) and, only if it is unsure, asks you to tick a box. We receive only a pass or fail result. Cloudflare handles this data under its own [privacy policy](https://www.cloudflare.com/privacypolicy/) and does not use it for advertising.
- **Browser notifications.** If you choose "Allow" for notifications, your browser gives us a subscription address at its push service (run by your browser maker, such as Google, Mozilla, Apple or Microsoft) and encryption keys, so we can send you notifications. We store those along with your browser, device type, country (from your connection), language and the page where you allowed them, and we count whether each notification arrived and was clicked, in totals per notification. We don't store your name, email or IP address for this. To stop notifications, turn them off for plantorelocate.com in your browser's site settings.
- **Guide views.** We count how many times each guide is opened, read to the end and shared, as daily totals per guide. We set no cookie for this and store no IP address or other details about you.
- **Usage data.** If analytics is enabled, Google Analytics 4 collects information about how the site is used, such as pages viewed, approximate location (country/region) and device type. We do not use it to identify you personally.
- **Advertising.** Google AdSense may use cookies or similar technologies to show ads and measure their performance. Where required (including in the UK and EEA), ads are only personalised with your consent, which you can manage through the consent message shown on the site.
- **Server logs.** Our hosting providers keep technical logs (for example, IP address, time of request and browser type) for security and reliability.
- **Calculators.** Our calculators run in your browser. The numbers you enter are not sent to or stored on our servers.

## Why we use it (legal basis)

- To reply to you (legitimate interests).
- To pass your help request to providers, and to send you email updates and browser notifications (your consent, which you can withdraw at any time).
- To understand and improve the site (consent, where required, otherwise legitimate interests).
- To show advertising that funds the site (consent for personalised ads where required).
- To keep the site secure (legitimate interests).

## Who we share it with

We use service providers who process data on our behalf: Railway (hosting), Cloudflare (content delivery and security), Google (analytics and advertising) and our email provider. Some of these providers may process data outside your country. Where that happens, they rely on recognised safeguards such as standard contractual clauses. If you ask us to, we also pass your help request to up to three relocation providers, who then handle your details under their own privacy policies. We don't sell personal data or share it with anyone else for their marketing.

## How long we keep it

Messages and help requests are kept for as long as needed to deal with your request and then for up to two years. Email update sign-ups are kept until you unsubscribe. Notification subscriptions are kept until you turn notifications off or your browser's push service tells us the subscription has ended. Comments stay on the page they were posted on until you ask us to remove them or we take them down; comments we don't publish are deleted, and those marked as spam are removed automatically after 30 days. Analytics data is kept according to the retention setting in Google Analytics (we use the shortest period that meets our needs). Server logs are kept for a short period by our hosting providers.

## Your rights

Depending on where you live, you may have the right to access, correct, delete or restrict the use of your personal data, to object to its use, and to withdraw consent at any time. To make a request, or to unsubscribe from email updates, use our [contact form](/contact/?topic=Privacy%20request) and choose **Privacy request**. You can also complain to your local data protection authority.

## Changes

We will update this page if our practices change and show the date of the latest version at the top.
`,
  },
  {
    slug: "cookie-policy",
    title: "Cookie policy",
    description: "Which cookies PlanToRelocate and its partners use, and how to control them.",
    updated: "2026-12-22",
    ads: false,
    body: `
Cookies are small files stored on your device. This page explains which ones may be used on plantorelocate.com.

## Strictly necessary

Used to make the site work and keep it secure, for example by our content delivery network (Cloudflare) and the Cloudflare Turnstile security check on our forms, which helps stop spam. These don't require consent.

## Remembering your likes

If you mark a guide as helpful, we set \`ptr_vid\`, a cookie holding a random ID, for up to one year. It only lets the site remember your like and count each browser once. It is set only when you press the button.

## Analytics

If enabled, Google Analytics sets cookies (such as \`_ga\`) to understand how visitors use the site. Where consent is required, these are only set after you agree.

## Advertising

Google AdSense and its partners may use cookies to show ads, limit how often you see the same ad and measure performance. In the UK and EEA, personalised advertising is only used with your consent. You can learn more about how Google uses data at [policies.google.com/technologies/partner-sites](https://policies.google.com/technologies/partner-sites).

## Managing your choices

- Use the consent message shown on the site to accept or reject optional cookies, and to change your choice later.
- You can also block or delete cookies in your browser settings.
- You can opt out of personalised Google ads at [adssettings.google.com](https://adssettings.google.com).

Questions: use our [contact form](/contact/).
`,
  },
  {
    slug: "terms",
    title: "Terms of use",
    description: "The terms that apply when you use plantorelocate.com, its guides, calculators, services directory and relocation planner.",
    updated: "2026-12-21",
    ads: false,
    body: `
By using plantorelocate.com you agree to these terms.

## Information only

Everything on this site is general information. It is not financial, tax, legal, immigration or other professional advice, and it doesn't take your personal circumstances into account. Always check official sources and consider professional advice before making decisions.

## Accuracy

We work to keep information accurate and up to date and show when each page was last updated. However, costs, rules and exchange rates change, and we can't guarantee that all information is complete or current.

## Calculators

Calculator results depend on the numbers you enter and the assumptions shown on each tool. They are estimates to help you plan, not guarantees.

## Intellectual property

The content, design, data compilations and logo on this site belong to PlanToRelocate unless stated otherwise. You may share links and quote short extracts with attribution and a link to the source page. Please don't copy whole pages or datasets without permission.

## Links to other websites

We link to official and third-party websites for reference. We aren't responsible for their content.

## Liability

To the extent permitted by law, we aren't liable for any loss arising from reliance on information on this site. Nothing in these terms limits liability that cannot be limited by law.

## Changes

We may update these terms. The date at the top shows the latest version.

## Contact

Use our [contact form](/contact/).
`,
  },
  {
    slug: "how-we-make-money",
    title: "How we make money",
    description: "How PlanToRelocate is funded: advertising, affiliate links and labelled listings, and the rules that keep them separate from our guides.",
    updated: "2026-12-21",
    ads: false,
    body: `
PlanToRelocate is free to read. We pay for research, fact-checking and hosting in four ways, and none of them decides what our guides say.

## Advertising

Google AdSense shows ads on some pages. Advertisers don't see our content before it is published and can't ask us to change it. Ads are labelled and kept apart from the article text.

## Affiliate links

Some links to companies, such as money transfer services or insurers, are affiliate links. If you sign up or buy through one, the company may pay us a commission. It costs you nothing extra. Pages with affiliate links say so near the top, each affiliate link is labelled, and these links are marked \`rel="sponsored"\` for search engines.

## Listings in our services directory

Companies can ask to appear in [Find relocation services](/services/). We list only providers we have checked on the official register for their country and type of service, and we say what we checked and when. Some listings are paid; they are labelled **Sponsored**.

## Referrals

If you ask for [help with your move](/get-relocation-help/) and tick the box that allows it, we may pass your request to up to three providers we have checked, and they may pay us a referral fee. We never pass on your details without that permission, and a fee never decides which providers we suggest.

## What stays independent

- Facts, figures and advice in our guides come from official sources and our own fact-checking, never from partners.
- No company pays to be mentioned in a guide or to change what it says. If a guide mentions a partner, it is because it is relevant, and the link is labelled.
- We don't rank providers as "best", we don't sell readers' personal data, and we share a request with a provider only when the reader asks us to.

Questions or a concern about a listing? Use our [contact form](/contact/).
`,
  },
  {
    slug: "disclaimer",
    title: "Disclaimer",
    description: "Important information about how to use the content and tools on PlanToRelocate.",
    updated: "2026-12-21",
    ads: false,
    body: `
- **Not advice.** Our content is general information only and is not financial, tax, legal or immigration advice.
- **Immigration rules change.** Always check the official government website before making plans. We link to official sources and show when we last reviewed each page.
- **Costs are indicative.** Prices vary by neighbourhood, lifestyle and time. Every figure shows its source and reference period; check the date before relying on it.
- **Converted amounts are approximate.** Currency conversions use the rate and date shown and are marked "≈".
- **Calculators are planning aids.** Results depend on your inputs and the stated assumptions.

If you find an error, please tell us through our [contact form](/contact/?topic=Correction).
`,
  },
];

export function staticPage(slug: string): StaticPage | undefined {
  return STATIC_PAGES.find((p) => p.slug === slug);
}
