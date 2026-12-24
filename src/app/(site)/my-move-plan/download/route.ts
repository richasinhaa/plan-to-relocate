import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { CLUSTERS } from "@/lib/clusters";
import { ORIGINS, buildPlan, parsePlan, planQuery } from "@/lib/move-plan";
import { absoluteUrl } from "@/lib/site";
import { checkKey } from "@/lib/signed";

export const dynamic = "force-dynamic";

const NAVY = rgb(0.02, 0.13, 0.24);
const ORANGE = rgb(0.92, 0.35, 0.05);
const INK = rgb(0.12, 0.16, 0.22);
const GREY = rgb(0.38, 0.43, 0.5);
const LINE = rgb(0.85, 0.88, 0.92);
const W = 595.28;
const H = 841.89;
const M = 48;

/** The built-in PDF fonts only cover Western European characters: swap typographic marks for plain ones. */
const plain = (s: string) =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/→/g, "->")
    .replace(/…/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of plain(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** /my-move-plan/download/?to=…: the visitor's plan as a printable PDF checklist. */
export async function GET(req: Request) {
  const plan = parsePlan(Object.fromEntries(new URL(req.url).searchParams));
  if (!plan) return new Response("Not found", { status: 404 });
  // Only with the key we give after the name-and-email form (and in the plan email).
  if (!checkKey(`plan:${planQuery(plan)}`, new URL(req.url).searchParams.get("k"))) return Response.redirect(new URL(`/my-move-plan/?${planQuery(plan)}#get-plan`, req.url), 302);
  const built = await buildPlan(plan);
  if (!built.total) return new Response("Not found", { status: 404 });

  const doc = await PDFDocument.create();
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const dest = plan.to === "undecided" ? "Choosing where to move" : (CLUSTERS.find((c) => c.slug === plan.to)?.name ?? "Your move");
  const origin = ORIGINS.find((o) => o.value === plan.from);
  const moveMonth = plan.when ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${plan.when}-01T00:00:00Z`)) : "";
  const today = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const planUrl = absoluteUrl(`/my-move-plan/?${planQuery(plan)}`);
  doc.setTitle(`My move plan: ${dest}`);
  doc.setAuthor("PlanToRelocate");
  doc.setSubject("A step-by-step checklist for moving abroad");

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const text = (s: string, x: number, yy: number, size: number, font = reg, color = INK) => page.drawText(plain(s), { x, y: yy, size, font, color });
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
  };
  const need = (h: number) => {
    if (y - h < M + 24) newPage();
  };
  const box = (x: number, yy: number, s: number) => page.drawRectangle({ x, y: yy, width: s, height: s, borderColor: GREY, borderWidth: 1, color: rgb(1, 1, 1) });

  // Header band
  page.drawRectangle({ x: 0, y: H - 92, width: W, height: 92, color: NAVY });
  text("PlanTo", M, H - 52, 22, bold, rgb(1, 1, 1));
  text("Relocate", M + bold.widthOfTextAtSize("PlanTo", 22), H - 52, 22, bold, ORANGE);
  text("Your World. Your Next Move.", M, H - 70, 9, reg, rgb(0.8, 0.85, 0.9));
  const site = "plantorelocate.com";
  text(site, W - M - reg.widthOfTextAtSize(site, 10), H - 52, 10, reg, rgb(0.85, 0.9, 0.95));
  y = H - 92 - 40;

  text(`My move plan: ${dest}`, M, y, 22, bold, NAVY);
  y -= 20;
  const facts = [origin && origin.value !== "other" ? `From ${origin.label.replace(/^The /, "the ")}` : "", moveMonth ? `Moving ${moveMonth}` : "", plan.work ? "Working there" : "", plan.kids ? "With children" : "", `Made ${today}`].filter(Boolean).join("  |  ");
  text(facts, M, y, 10, reg, GREY);
  y -= 22;
  for (const l of wrap(`${built.total} tasks in the order you'll need them. Tick each step as you go. Dates are a guide: visa processing times vary, so check the official source for your route.`, reg, 10, W - 2 * M)) {
    text(l, M, y, 10, reg, INK);
    y -= 14;
  }
  y -= 8;

  built.phases.forEach((ph, i) => {
    need(70);
    y -= 10;
    page.drawCircle({ x: M + 10, y: y + 4, size: 11, color: NAVY });
    const n = String(i + 1);
    text(n, M + 10 - bold.widthOfTextAtSize(n, 11) / 2, y, 11, bold, rgb(1, 1, 1));
    text(ph.title, M + 30, y, 16, bold, NAVY);
    text(ph.when, M + 30 + bold.widthOfTextAtSize(plain(ph.title), 16) + 10, y + 1, 10, bold, ORANGE);
    y -= 22;

    for (const t of ph.tasks) {
      const tx = M + 20;
      const tw = W - M - tx;
      const titleLines = wrap(t.title, bold, 11.5, tw - 120);
      const detail = wrap(t.detail, reg, 9.5, tw);
      need(titleLines.length * 15 + detail.length * 12 + 30);
      page.drawLine({ start: { x: M, y: y + 14 }, end: { x: W - M, y: y + 14 }, thickness: 0.6, color: LINE });
      box(M + 2, y - 1, 10);
      titleLines.forEach((l, k) => text(l, tx, y - k * 15, 11.5, bold, INK));
      const due = plain(t.due + (t.optional ? `  (${t.optional.toLowerCase()})` : ""));
      text(due, W - M - reg.widthOfTextAtSize(due, 9), y, 9, reg, t.due === "As soon as you can" ? ORANGE : GREY);
      y -= titleLines.length * 15;
      for (const l of detail) {
        text(l, tx, y, 9.5, reg, GREY);
        y -= 12;
      }
      y -= 3;
      for (const step of t.steps) {
        const lines = wrap(step, reg, 9.5, tw - 16);
        need(lines.length * 12 + 4);
        box(tx, y - 1, 7);
        lines.forEach((l, k) => text(l, tx + 14, y - k * 12, 9.5, reg, INK));
        y -= lines.length * 12 + 3;
      }
      const links = [...t.guides.map((g) => `Guide: ${absoluteUrl(g.href)}`), ...(t.tool ? [`${t.tool.label}: ${absoluteUrl(t.tool.href)}`] : [])];
      for (const l of links) {
        need(12);
        text(l, tx, y - 2, 8.5, reg, rgb(0.1, 0.3, 0.6));
        y -= 12;
      }
      y -= 16;
    }
  });

  need(40);
  y -= 6;
  for (const l of wrap(`Your plan online, with links and progress you can tick: ${planUrl}`, reg, 9, W - 2 * M)) {
    text(l, M, y, 9, reg, GREY);
    y -= 12;
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const foot = "General information, not legal, tax, financial or immigration advice. Check the official sources each guide links to.";
    p.drawText(foot, { x: M, y: 28, size: 7.5, font: reg, color: GREY });
    const num = `${i + 1} / ${pages.length}`;
    p.drawText(num, { x: W - M - reg.widthOfTextAtSize(num, 8), y: 28, size: 8, font: reg, color: GREY });
  });

  const bytes = await doc.save();
  const name = `move-plan-${plan.to === "undecided" ? "choosing" : plan.to.replace(/^moving-to-/, "")}${plan.when ? `-${plan.when}` : ""}.pdf`;
  return new Response(Buffer.from(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
