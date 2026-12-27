import { absoluteUrl } from "@/lib/site";
import { MAGNETS, type Magnet } from "@/lib/magnets";
import { magnetDownload } from "@/lib/magnet-links";
import { unsubscribeUrl } from "@/lib/email";

export type Email = { to: string; subject: string; html: string; text: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const first = (name?: string | null) => (name ? name.trim().split(/\s+/)[0] : "");
const hi = (name?: string | null) => (first(name) ? `Hi ${esc(first(name))},` : "Hi there,");

const button = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:#ea580c;color:#ffffff;font-weight:700;text-decoration:none;padding:13px 24px;border-radius:999px">${esc(label)}</a>`;

function layout(to: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#0b2239">
<div style="max-width:560px;margin:0 auto;padding:28px 16px">
  <div style="margin-bottom:18px"><a href="${esc(absoluteUrl("/"))}"><img src="${esc(absoluteUrl("/brand/plantorelocate-logo-email.png"))}" width="216" height="56" alt="PlanToRelocate" style="display:block;border:0;height:56px;width:216px"></a></div>
  <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;padding:28px;font-size:15px;line-height:1.6">${body}</div>
  <p style="font-size:12px;color:#64748b;line-height:1.5;margin-top:18px">You're getting this because you asked for it on plantorelocate.com.
  <a href="${esc(unsubscribeUrl(to))}" style="color:#64748b">Unsubscribe</a> any time.</p>
</div></body></html>`;
}

const others = (except: string) =>
  MAGNETS.filter((m) => m.slug !== except)
    .slice(0, 4)
    .map((m) => `<li style="margin:4px 0"><a href="${esc(absoluteUrl("/free-checklists/"))}" style="color:#0b2a4a">${esc(m.title)}</a></li>`)
    .join("");

/** Sent when someone asks for a free checklist (also the welcome email for newsletter signups). */
export function checklistEmail(to: string, m: Magnet, name?: string | null): Email {
  const url = absoluteUrl(magnetDownload(m));
  return {
    to,
    subject: `Your ${m.short} is here`,
    html: layout(to, `<p style="margin-top:0">${hi(name)}</p>
<p>Here's your <b>${esc(m.title)}</b> (${m.pages} printable pages). ${esc(m.blurb)}</p>
<p style="margin:24px 0">${button(url, "Download the PDF")}</p>
<p>Print it or fill it in on a tablet, and tick things off as you go.</p>
<p><b>More checklists:</b></p><ul style="padding-left:18px;margin:0">${others(m.slug)}</ul>
<p style="margin-top:20px">Got a question about your move? Reply to this email or ask Romi, our chat assistant, on any page of <a href="${esc(absoluteUrl("/"))}" style="color:#0b2a4a">plantorelocate.com</a>.</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `${first(name) ? `Hi ${first(name)},` : "Hi there,"}

Here's your ${m.title} (${m.pages} printable pages):
${url}

More checklists: ${absoluteUrl("/free-checklists/")}

Happy planning,
The PlanToRelocate team

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}

export type ResultRow = { label: string; value: string };

/** A calculator's results, as the visitor saw them. */
export function resultsEmail(to: string, tool: { title: string; path: string }, heading: string, rows: ResultRow[], m: Magnet): Email {
  const url = absoluteUrl(tool.path);
  const table = rows
    .map((r, i) => `<tr><td style="padding:8px 0;border-top:${i ? "1px solid #e2e8f0" : "0"};color:#475569">${esc(r.label)}</td><td style="padding:8px 0;border-top:${i ? "1px solid #e2e8f0" : "0"};text-align:right;font-weight:700">${esc(r.value)}</td></tr>`)
    .join("");
  return {
    to,
    subject: `Your results: ${tool.title}`,
    html: layout(to, `<p style="margin-top:0">Hi there,</p>
<p>Here are your results from the <b>${esc(tool.title)}</b>.</p>
<p style="font-weight:700;margin-bottom:4px">${esc(heading)}</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">${table}</table>
<p style="font-size:12px;color:#64748b">Estimates based on the figures you entered. General information only, not financial advice.</p>
<p style="margin:22px 0">${button(url, "Open the calculator again")}</p>
<p><b>With your results:</b> the ${esc(m.title)}. <a href="${esc(absoluteUrl(magnetDownload(m)))}" style="color:#0b2a4a">Download the PDF</a>.</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `Your results from the ${tool.title}

${heading}
${rows.map((r) => `${r.label}: ${r.value}`).join("\n")}

Estimates based on the figures you entered. General information only.
Open the calculator again: ${url}
${m.title}: ${absoluteUrl(magnetDownload(m))}

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}

/** After a visitor asks Romi for more about a place. The team may still follow up personally. */
export function romiEmail(to: string, name: string, place: string, guides: { title: string; url: string }[], m: Magnet): Email {
  const list = guides.map((g) => `<li style="margin:6px 0"><a href="${esc(absoluteUrl(g.url))}" style="color:#0b2a4a;font-weight:600">${esc(g.title)}</a></li>`).join("");
  return {
    to,
    subject: `More on ${place}, as promised`,
    html: layout(to, `<p style="margin-top:0">${hi(name)}</p>
<p>Thanks for chatting with Romi. Here's more on <b>${esc(place)}</b> to keep your plans moving.</p>
${list ? `<p><b>Our guides to read next:</b></p><ul style="padding-left:18px;margin:0">${list}</ul>` : ""}
<p style="margin-top:20px"><b>For you:</b> the ${esc(m.title)}, ${m.pages} printable pages.</p>
<p style="margin:18px 0">${button(absoluteUrl(magnetDownload(m)), "Download the PDF")}</p>
<p>If you have a specific question, just reply to this email: a real person on our team reads every reply.</p>
<p style="margin-bottom:0">Happy planning,<br>Romi and the PlanToRelocate team</p>`),
    text: `${first(name) ? `Hi ${first(name)},` : "Hi there,"}

Thanks for chatting with Romi. Here's more on ${place}.

${guides.map((g) => `- ${g.title}: ${absoluteUrl(g.url)}`).join("\n")}

${m.title}: ${absoluteUrl(magnetDownload(m))}

Reply to this email with any question.
Romi and the PlanToRelocate team

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}

type Link = { title: string; url: string };
const linkList = (items: Link[]) => items.map((g) => `<li style="margin:6px 0"><a href="${esc(absoluteUrl(g.url))}" style="color:#0b2a4a;font-weight:600">${esc(g.title)}</a></li>`).join("");

/** A My move plan, sent to the visitor who built it: guides grouped by when they matter, with a link back to the live plan. */
export function planEmail(to: string, name: string, pdfUrl: string, planUrl: string, phases: { title: string; when: string; items: Link[] }[]): Email {
  const blocks = phases
    .map((p) => `<p style="margin:22px 0 4px"><b>${esc(p.title)}</b> <span style="color:#64748b">· ${esc(p.when)}</span></p><ul style="padding-left:18px;margin:0">${linkList(p.items)}</ul>`)
    .join("");
  const total = phases.reduce((n, p) => n + p.items.length, 0);
  return {
    to,
    subject: "Your move plan, step by step",
    html: layout(to, `<p style="margin-top:0">${hi(name)}</p>
<p>Here's the move plan you built on PlanToRelocate: ${total} things to do, in order, each with the steps to take and a guide that explains how.</p>
<p style="margin:22px 0">${button(pdfUrl, "Download my plan (PDF)")}</p>
<p>You can also <a href="${esc(planUrl)}" style="color:#0b2a4a">open your plan online</a> and tick things off as you go (your ticks are kept on the device you use).</p>
${blocks}
<p style="margin-top:24px">Rules and costs change, so every guide shows when it was last checked. Got a question? Just reply to this email.</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `${name ? `Hi ${name},` : "Hi there,"}

Here's the move plan you built on PlanToRelocate.

Download it (PDF): ${pdfUrl}
Open it online: ${planUrl}

${phases.map((p) => `${p.title} (${p.when})\n${p.items.map((g) => `- ${g.title}: ${absoluteUrl(g.url)}`).join("\n")}`).join("\n\n")}

Happy planning,
The PlanToRelocate team

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}

/** One email of a journey's email course: one stage, its guides and what helps at that step. */
export function courseEmail(to: string, journey: { name: string; url: string }, step: { n: number; of: number; name: string; guides: Link[]; help: Link[] }, next: string | null): Email {
  const intro =
    step.n === 1
      ? `<p>Welcome to the <b>${esc(journey.name)}</b> journey by email. Each week we'll send you one stage of the move, with the guides to read for it. There are ${step.of} stages.</p>`
      : `<p>Here's stage ${step.n} of ${step.of} of your <b>${esc(journey.name)}</b> journey.</p>`;
  return {
    to,
    subject: `${journey.name}, stage ${step.n} of ${step.of}: ${step.name}`,
    html: layout(to, `<p style="margin-top:0">Hi there,</p>
${intro}
<p style="margin:22px 0 4px;font-size:17px"><b>Stage ${step.n}: ${esc(step.name)}</b></p>
<ul style="padding-left:18px;margin:0">${linkList(step.guides)}</ul>
${step.help.length ? `<p style="margin:20px 0 4px"><b>Helpful at this stage</b></p><ul style="padding-left:18px;margin:0">${linkList(step.help)}</ul>` : ""}
<p style="margin:24px 0">${button(journey.url, "See the whole journey")}</p>
<p>${next ? `Next week: <b>${esc(next)}</b>.` : "That's the last stage. Good luck with the move!"} Got a question? Just reply to this email.</p>
<p style="margin-bottom:0">The PlanToRelocate team</p>`),
    text: `Hi there,

${journey.name}, stage ${step.n} of ${step.of}: ${step.name}

${step.guides.map((g) => `- ${g.title}: ${absoluteUrl(g.url)}`).join("\n")}
${step.help.length ? `\nHelpful at this stage:\n${step.help.map((g) => `- ${g.title}: ${absoluteUrl(g.url)}`).join("\n")}\n` : ""}
The whole journey: ${journey.url}
${next ? `Next week: ${next}.` : "That's the last stage."}

The PlanToRelocate team

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}

/** A one-time sign-in link for a reader account. No newsletter footer links beyond the usual unsubscribe. */
export function signInEmail(to: string, name: string | null | undefined, url: string, minutes: number): Email {
  return {
    to,
    subject: "Your PlanToRelocate sign-in link",
    html: layout(to, `<p style="margin-top:0">${hi(name)}</p>
<p>Here's your link to sign in to PlanToRelocate. Your move plan, the steps you've ticked and your saved results will be there on any phone or computer you sign in on.</p>
<p style="margin:24px 0">${button(url, "Sign in")}</p>
<p style="font-size:13px;color:#475569">The link works once and expires in ${minutes} minutes. If you didn't ask for it, you can ignore this email: nobody can sign in without it.</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `${first(name) ? `Hi ${first(name)},` : "Hi there,"}

Sign in to PlanToRelocate with this link (works once, expires in ${minutes} minutes):
${url}

If you didn't ask for it, ignore this email.

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}

/** The full "Where should I move?" report. */
export function quizEmail(to: string, name: string, ranked: { name: string; score: number; good: string[]; watch: string[]; href: string; cta: string }[]): Email {
  const card = (c: (typeof ranked)[number], i: number) => `<div style="border:1px solid #e2e8f0;border-radius:16px;padding:16px;margin:12px 0${i === 0 ? ";border-color:#fdba74;background:#fff7ed" : ""}">
<div style="font-weight:800;font-size:17px">${i + 1}. ${esc(c.name)} <span style="color:#ea580c;float:right">${c.score}% match</span></div>
<ul style="padding-left:18px;margin:10px 0 6px">${c.good.map((g) => `<li style="margin:3px 0">${esc(g)}</li>`).join("")}</ul>
${c.watch.length ? `<div style="font-size:13px;color:#92400e;margin-top:6px"><b>Worth knowing:</b> ${c.watch.map(esc).join(" · ")}</div>` : ""}
<div style="margin-top:10px"><a href="${esc(absoluteUrl(c.href))}" style="color:#c2410c;font-weight:700">${esc(c.cta)} →</a></div></div>`;
  return {
    to,
    subject: `Your shortlist: ${ranked.slice(0, 3).map((c) => c.name).join(", ")}`,
    html: layout(to, `<p style="margin-top:0">${hi(name)}</p>
<p>Here's your full report from the <b>Where should I move?</b> quiz: all ten countries ranked against your answers, with what counts in each one's favor and what to look into.</p>
${ranked.map(card).join("")}
<p style="margin:24px 0">${button(absoluteUrl("/tools/work-visa-finder/"), "Check which work visa fits you")}</p>
<p style="font-size:13px;color:#475569">Scores compare official figures (prices, jobs, safety, climate, tax and the years to settle) against what you told us matters. They're a starting point for your research, not advice: rules change, so check each country's official sources before you decide.</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `${hi(name).replace(/&#39;/g, "'")}

Your full "Where should I move?" report:

${ranked.map((c, i) => `${i + 1}. ${c.name} (${c.score}% match)\n${c.good.map((g) => `  + ${g}`).join("\n")}\n${c.watch.map((w) => `  ! ${w}`).join("\n")}\n  ${absoluteUrl(c.href)}`).join("\n\n")}

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}

type VisaRouteLite = { name: string; oneLine: string; url: string; pr: string; salary: { amount: number | null; currency: string | null; period: string | null } | null; language: string | null; processing: string | null };
export function visaEmail(to: string, name: string, slug: string, country: { name: string; journey: string; checker: string | null }, checked: { route: VisaRouteLite; fit: string; why: string[] }[]): Email {
  const fits = checked.filter((c) => c.fit !== "no");
  const money = (s: VisaRouteLite["salary"]) => (s?.amount && s.currency ? `${new Intl.NumberFormat("en-US", { style: "currency", currency: s.currency, maximumFractionDigits: 0 }).format(s.amount)} ${s.period === "month" ? "a month" : s.period === "hour" ? "an hour" : "a year"}` : null);
  const pr = (p: string) => (p === "yes" ? "Can lead to permanent residence" : p === "possible" ? "Can lead to permanent residence through another step" : "Temporary");
  const card = (c: (typeof fits)[number]) => {
    const r = c.route;
    const facts = [money(r.salary) && `<b>Minimum salary:</b> ${esc(money(r.salary)!)}`, r.language && `<b>Language:</b> ${esc(r.language)}`, r.processing && `<b>Processing:</b> ${esc(r.processing)}`, `<b>Long term:</b> ${pr(r.pr)}`].filter(Boolean);
    return `<div style="border:1px solid ${c.fit === "best" ? "#fdba74" : "#e2e8f0"};border-radius:16px;padding:16px;margin:12px 0${c.fit === "best" ? ";background:#fff7ed" : ""}">
<div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#c2410c">${c.fit === "best" ? "Best fit" : "Also worth a look"}</div>
<div style="font-weight:800;font-size:17px;margin-top:4px">${esc(r.name)}</div>
<p style="margin:6px 0;color:#334155">${esc(r.oneLine)}</p>
<ul style="padding-left:18px;margin:8px 0;color:#334155;font-size:14px">${facts.map((f) => `<li style="margin:3px 0">${f}</li>`).join("")}${c.why.map((w) => `<li style="margin:3px 0;color:#92400e">${esc(w)}</li>`).join("")}</ul>
</div>`;
  };
  const link = absoluteUrl(`/tools/work-visa-finder/?country=${slug}`);
  return {
    to,
    subject: fits.length ? `Your ${country.name} visa routes: ${fits.slice(0, 2).map((c) => c.route.name.replace(/ \(.*\)$/, "")).join(", ")}` : `Your ${country.name} visa check`,
    html: layout(to, `<p style="margin-top:0">${hi(name)}</p>
<p>Here are the <b>${country.name}</b> work and residence routes that match what you told us, with the main criteria for each.</p>
${fits.length ? fits.map(card).join("") : `<p>None of the main routes matched your answers. Try the finder again with a different situation.</p>`}
<p style="margin:24px 0">${button(absoluteUrl(`/guides/${country.journey}/`), `Follow the ${country.name} journey`)}</p>
<p style="font-size:13px;color:#475569">This is general information from official government sources, not immigration advice. Rules, salaries and fees change, so check the latest criteria before you apply. <a href="${esc(link)}">Check again</a>.</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `${hi(name).replace(/&#39;/g, "'")}

Your ${country.name} visa routes:

${fits.map((c) => `${c.fit === "best" ? "BEST FIT" : "ALSO"}: ${c.route.name}\n  ${c.route.oneLine}`).join("\n\n") || "No main route matched your answers."}

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}

/** One email of the short follow-up series after the quiz or visa finder report. */
export function followUpEmail(to: string, name: string | null, step: { subject: string; intro: string; heading: string; links: Link[]; button: Link; outro: string }): Email {
  return {
    to,
    subject: step.subject,
    html: layout(to, `<p style="margin-top:0">${hi(name)}</p>
<p>${esc(step.intro)}</p>
<p style="margin:24px 0">${button(absoluteUrl(step.button.url), step.button.title)}</p>
${step.links.length ? `${step.heading ? `<p style="margin:20px 0 4px"><b>${esc(step.heading)}</b></p>` : ""}<ul style="padding-left:18px;margin:0">${linkList(step.links)}</ul>` : ""}
<p style="margin-top:22px">${esc(step.outro)}</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `${first(name) ? `Hi ${first(name)},` : "Hi there,"}

${step.intro}

${step.button.title}: ${absoluteUrl(step.button.url)}
${step.links.length ? `\n${step.heading ? `${step.heading}:\n` : ""}${step.links.map((l) => `- ${l.title}: ${absoluteUrl(l.url)}`).join("\n")}\n` : ""}
${step.outro}

The PlanToRelocate team

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}
