import { absoluteUrl } from "@/lib/site";
import { MAGNETS, magnetFile, type Magnet } from "@/lib/magnets";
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
  <div style="font-weight:800;font-size:20px;margin-bottom:18px"><span style="color:#021e39">PlanTo</span><span style="color:#ea580c">Relocate</span></div>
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
  const url = absoluteUrl(magnetFile(m));
  return {
    to,
    subject: `Your free ${m.short} is here`,
    html: layout(to, `<p style="margin-top:0">${hi(name)}</p>
<p>Here's your free <b>${esc(m.title)}</b> (${m.pages} printable pages). ${esc(m.blurb)}</p>
<p style="margin:24px 0">${button(url, "Download the PDF")}</p>
<p>Print it or fill it in on a tablet, and tick things off as you go.</p>
<p><b>More free checklists:</b></p><ul style="padding-left:18px;margin:0">${others(m.slug)}</ul>
<p style="margin-top:20px">Got a question about your move? Reply to this email or ask Romi, our chat assistant, on any page of <a href="${esc(absoluteUrl("/"))}" style="color:#0b2a4a">plantorelocate.com</a>.</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `${first(name) ? `Hi ${first(name)},` : "Hi there,"}

Here's your free ${m.title} (${m.pages} printable pages):
${url}

More free checklists: ${absoluteUrl("/free-checklists/")}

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
<p><b>Free with your results:</b> the ${esc(m.title)}. <a href="${esc(absoluteUrl(magnetFile(m)))}" style="color:#0b2a4a">Download the PDF</a>.</p>
<p style="margin-bottom:0">Happy planning,<br>The PlanToRelocate team</p>`),
    text: `Your results from the ${tool.title}

${heading}
${rows.map((r) => `${r.label}: ${r.value}`).join("\n")}

Estimates based on the figures you entered. General information only.
Open the calculator again: ${url}
Free ${m.title}: ${absoluteUrl(magnetFile(m))}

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
<p style="margin-top:20px"><b>Free for you:</b> the ${esc(m.title)}, ${m.pages} printable pages.</p>
<p style="margin:18px 0">${button(absoluteUrl(magnetFile(m)), "Download the PDF")}</p>
<p>If you have a specific question, just reply to this email: a real person on our team reads every reply.</p>
<p style="margin-bottom:0">Happy planning,<br>Romi and the PlanToRelocate team</p>`),
    text: `${first(name) ? `Hi ${first(name)},` : "Hi there,"}

Thanks for chatting with Romi. Here's more on ${place}.

${guides.map((g) => `- ${g.title}: ${absoluteUrl(g.url)}`).join("\n")}

Free ${m.title}: ${absoluteUrl(magnetFile(m))}

Reply to this email with any question.
Romi and the PlanToRelocate team

Unsubscribe: ${unsubscribeUrl(to)}`,
  };
}
