"use server";

import { prisma } from "@/lib/db";
import { ipHash } from "@/lib/visitor";
import { CAPTCHA_FAILED, captchaOk } from "@/lib/captcha";
import { HOUSEHOLDS, LEAD_SERVICES, MOVE_WINDOWS } from "@/lib/lead-options";
import { PLANNER, magnetBySlug, magnetFor } from "@/lib/magnets";
import { magnetDownload } from "@/lib/magnet-links";
import { signKey } from "@/lib/signed";
import { TOOLS } from "@/lib/tools/registry";
import { sendEmail, syncContact } from "@/lib/email";
import { checklistEmail, resultsEmail } from "@/lib/email-templates";

export type LeadState = { ok?: boolean; error?: string; file?: string; emailed?: boolean; pdf?: string; ics?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);

/** Every download and email sign-up asks for a first name as well as an email address. */
function nameFrom(fd: FormData): { name?: string; error?: string } {
  const name = clean(String(fd.get("name") ?? ""), 80);
  if (name.length < 2) return { error: "Please add your name." };
  if (/https?:\/\/|www\.|@/i.test(name)) return { error: "Please enter just your name." };
  return { name };
}
const pick = <T extends readonly string[]>(list: T, v: string) => ((list as readonly string[]).includes(v) ? v : null);

/** Shared spam checks: honeypot, minimum time on page, captcha, rate limit per hashed IP. */
async function screen(fd: FormData, minMs: number): Promise<{ ip: string | null; error?: string; silent?: boolean }> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  if (get("website")) return { ip: null, silent: true };
  const started = Number(get("t"));
  if (!started || Date.now() - started < minMs) return { ip: null, error: "Please take a moment and try again." };
  if (!(await captchaOk(fd))) return { ip: null, error: CAPTCHA_FAILED };
  const ip = await ipHash();
  if (ip) {
    const recent = await prisma.lead.count({ where: { ipHash: ip, createdAt: { gte: new Date(Date.now() - 3600_000) } } });
    if (recent >= 5) return { ip, error: "We've had several requests from your connection. Please try again later." };
  }
  return { ip };
}

function sourcePath(fd: FormData) {
  const p = String(fd.get("source") ?? "").trim();
  return p.startsWith("/") ? p.slice(0, 300) : null;
}

export async function submitMoveHelp(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 4000);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };

  const name = clean(get("name"), 80);
  const email = clean(get("email"), 200).toLowerCase();
  const phone = clean(get("phone"), 40) || null;
  const fromCountry = clean(get("from"), 60) || null;
  const toCountry = clean(get("to"), 60) || null;
  const toCity = clean(get("city"), 60) || null;
  const moveWindow = pick(MOVE_WINDOWS, get("when"));
  const household = pick(HOUSEHOLDS, get("household"));
  const services = fd.getAll("services").map(String).filter((k) => LEAD_SERVICES.some((x) => x.key === k));
  const notes = get("notes").replace(/\r\n/g, "\n").slice(0, 1500) || null;

  if (!name) return { error: "Please add your name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address so we can reply." };
  if (!toCountry) return { error: "Please choose where you are moving to." };
  if (phone && !/^[+()\d\s.-]{6,40}$/.test(phone)) return { error: "Please check the phone number, or leave it blank." };
  if (/https?:\/\/|www\./i.test(`${name} ${notes ?? ""}`)) return { error: "Please leave out links." };

  const dup = await prisma.lead.findFirst({
    where: { kind: "MOVE_HELP", email, toCountry, createdAt: { gte: new Date(Date.now() - 86400_000) } },
    select: { id: true },
  });
  if (dup) return { ok: true };

  await prisma.lead.create({
    data: {
      kind: "MOVE_HELP",
      name, email, phone, fromCountry, toCountry, toCity, moveWindow, household, services, notes,
      shareConsent: get("share") === "1",
      updatesConsent: get("updates") === "1",
      sourcePath: sourcePath(fd),
      ipHash: s.ip,
    },
  });
  return { ok: true };
}

export async function subscribeUpdates(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 2000);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const n = nameFrom(fd);
  if (n.error) return { error: n.error };
  const name = n.name!;
  const toCountry = clean(get("to"), 60) || null;

  const existing = await prisma.lead.findFirst({ where: { email, updatesConsent: true }, select: { id: true } });
  if (existing) return { ok: true, file: magnetDownload(PLANNER) };
  const lead = await prisma.lead.create({
    data: { kind: "UPDATES", email, name, toCountry, updatesConsent: true, magnet: PLANNER.slug, sourcePath: sourcePath(fd), ipHash: s.ip },
  });
  // Welcome email with the free planner.
  const emailed = await sendEmail(checklistEmail(email, PLANNER, name));
  if (emailed) await prisma.lead.update({ where: { id: lead.id }, data: { emailedAt: new Date() } });
  await syncContact(email, name);
  return { ok: true, file: magnetDownload(PLANNER), emailed };
}

/** Free checklist in exchange for an email address (and newsletter signup, as the form says). */
export async function getChecklist(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 1500);
  const m = magnetBySlug(get("magnet")) ?? PLANNER;
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const n = nameFrom(fd);
  if (n.error) return { error: n.error };
  const name = n.name!;

  // Same checklist asked for again today: show the download, don't email twice.
  const dup = await prisma.lead.findFirst({
    where: { kind: "DOWNLOAD", email, magnet: m.slug, createdAt: { gte: new Date(Date.now() - 86400_000) } },
    select: { id: true },
  });
  if (dup) return { ok: true, file: magnetDownload(m) };

  const lead = await prisma.lead.create({
    data: {
      kind: "DOWNLOAD", email, name, magnet: m.slug, updatesConsent: true,
      toCountry: clean(get("to"), 60) || null, toCity: clean(get("city"), 60) || null,
      sourcePath: sourcePath(fd), ipHash: s.ip,
    },
  });
  const emailed = await sendEmail(checklistEmail(email, m, name));
  if (emailed) await prisma.lead.update({ where: { id: lead.id }, data: { emailedAt: new Date() } });
  await syncContact(email, name);
  return { ok: true, file: magnetDownload(m), emailed };
}

/** Emails a calculator's results. Rows come from the visitor's browser, so they are short plain text only. */
export async function emailResults(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 1500);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const tool = TOOLS.find((t) => t.slug === get("tool"));
  if (!tool) return { error: "Something went wrong. Please refresh the page and try again." };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };

  let rows: { label: string; value: string }[] = [];
  try {
    const raw = JSON.parse(get("rows")) as unknown;
    if (Array.isArray(raw))
      rows = raw
        .slice(0, 40)
        .map((r) => ({ label: clean(String((r as { label?: unknown })?.label ?? ""), 80), value: clean(String((r as { value?: unknown })?.value ?? ""), 60) }))
        .filter((r) => r.label && r.value);
  } catch {}
  const heading = clean(get("heading"), 120) || tool.name;
  if (!rows.length) return { error: "Fill in the calculator first, then send your results." };
  if (/https?:\/\/|www\.|<|>/i.test(JSON.stringify(rows) + heading)) return { error: "Please leave out links." };

  const m = magnetFor(`${tool.name} ${tool.description}`);
  const lead = await prisma.lead.create({
    data: {
      kind: "RESULTS", email, magnet: tool.slug, updatesConsent: get("updates") === "1",
      notes: `${heading}\n${rows.map((r) => `${r.label}: ${r.value}`).join("\n")}`.slice(0, 1500),
      sourcePath: sourcePath(fd), ipHash: s.ip,
    },
  });
  const emailed = await sendEmail(resultsEmail(email, { title: tool.name, path: `/tools/${tool.slug}/` }, heading, rows, m));
  if (emailed) await prisma.lead.update({ where: { id: lead.id }, data: { emailedAt: new Date() } });
  if (get("updates") === "1") await syncContact(email);
  if (!emailed) return { error: "We couldn't send the email just now. Please try again later." };
  return { ok: true, emailed };
}

/** Emails a My move plan to the visitor who built it (and signs them up, as the form says). */
export async function emailPlan(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 1500);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const n = nameFrom(fd);
  if (n.error) return { error: n.error };
  const name = n.name!;
  const { parsePlan, planQuery, buildPlan } = await import("@/lib/move-plan");
  const plan = parsePlan(Object.fromEntries(new URLSearchParams(get("plan"))));
  if (!plan) return { error: "Something went wrong. Please refresh the page and try again." };
  const q = planQuery(plan);
  const k = signKey(`plan:${q}`);
  const links = { pdf: `/my-move-plan/download/?${q}&k=${k}`, ics: plan.when ? `/my-move-plan/calendar/?${q}&k=${k}` : undefined };
  const built = await buildPlan(plan);
  if (!built.total) return { error: "We couldn't build a plan for this choice yet. Please try another." };
  const dup = await prisma.lead.findFirst({ where: { kind: "PLAN", email, magnet: q, createdAt: { gte: new Date(Date.now() - 86400_000) } }, select: { id: true } });
  if (dup) return { ok: true, emailed: true, ...links };
  const lead = await prisma.lead.create({
    data: { kind: "PLAN", email, name, magnet: q, toCountry: plan.to, moveWindow: plan.when || null, updatesConsent: true, sourcePath: sourcePath(fd), ipHash: s.ip },
  });
  const { planEmail } = await import("@/lib/email-templates");
  const { absoluteUrl } = await import("@/lib/site");
  const emailed = await sendEmail(planEmail(email, name, absoluteUrl(links.pdf), absoluteUrl(`/my-move-plan/?${q}`), built.phases.map((p) => ({ title: p.title, when: p.when, items: p.tasks.map((t) => ({ title: `${t.title} (${t.due.toLowerCase()})`, url: t.guides[0]?.href ?? t.tool?.href ?? `/my-move-plan/?${q}` })) }))));
  if (emailed) await prisma.lead.update({ where: { id: lead.id }, data: { emailedAt: new Date() } });
  await syncContact(email, name);
  return { ok: true, emailed, ...links };
}

/** Joins a journey's email course: step 1 now, then one step a week. */
export async function joinCourse(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 1500);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const n = nameFrom(fd);
  if (n.error) return { error: n.error };
  const name = n.name!;
  const { getCluster } = await import("@/lib/clusters");
  const c = getCluster(get("journey"));
  if (!c) return { error: "Something went wrong. Please refresh the page and try again." };
  const existing = await prisma.courseEnrollment.findUnique({ where: { email_journey: { email, journey: c.slug } } });
  if (existing?.active) return { ok: true, emailed: true };
  await prisma.lead.create({ data: { kind: "COURSE", email, name, magnet: c.slug, updatesConsent: true, sourcePath: sourcePath(fd), ipHash: s.ip } });
  const e = existing
    ? await prisma.courseEnrollment.update({ where: { id: existing.id }, data: { active: true, sent: 0, nextSendAt: new Date(), finishedAt: null } })
    : await prisma.courseEnrollment.create({ data: { email, journey: c.slug, nextSendAt: new Date() } });
  const { sendNext } = await import("@/lib/course");
  const emailed = await sendNext(e);
  await syncContact(email, name);
  return { ok: true, emailed };
}

/** Plan steps ticked on the device that asked for a sign-in link, so they're saved wherever the link is opened. */
function doneFrom(raw: string): string[] {
  try {
    const ids = JSON.parse(raw) as unknown;
    return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string" && /^[a-z0-9:/_.-]{1,160}$/i.test(x)).slice(0, 400) : [];
  } catch {
    return [];
  }
}

/** Emails a one-time sign-in link, so a reader's plan and results follow them across devices. */
export async function requestSignIn(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 1500);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const n = nameFrom(fd);
  if (n.error) return { error: n.error };
  const { LINK_MINUTES, newToken, safeNext, tokenHash } = await import("@/lib/reader");
  const recent = await prisma.readerToken.count({ where: { email, createdAt: { gte: new Date(Date.now() - 3600_000) } } });
  if (recent >= 4) return { error: "We've sent several links to this address in the last hour. Please use the newest one in your inbox." };
  const token = newToken();
  await prisma.readerToken.create({
    data: { tokenHash: tokenHash(token), email, name: n.name, next: safeNext(get("next")), done: doneFrom(get("done")), expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) },
  });
  const known = await prisma.lead.findFirst({ where: { kind: "ACCOUNT", email }, select: { id: true } });
  if (!known) await prisma.lead.create({ data: { kind: "ACCOUNT", email, name: n.name, updatesConsent: true, sourcePath: sourcePath(fd), ipHash: s.ip } });
  const { absoluteUrl } = await import("@/lib/site");
  const { signInEmail } = await import("@/lib/email-templates");
  const emailed = await sendEmail(signInEmail(email, n.name, absoluteUrl(`/account/verify/?t=${token}`), LINK_MINUTES));
  if (!known) await syncContact(email, n.name);
  if (!emailed) return { error: "We couldn't send the email just now. Please try again in a few minutes." };
  return { ok: true, emailed };
}

/** Queues the short follow-up series. A failure here never stops the report itself from being sent. */
async function followUpLater(email: string, kind: "quiz" | "visa", countries: string[]) {
  try {
    const { startFollowUp } = await import("@/lib/follow-up");
    await startFollowUp(email, kind, countries);
  } catch (err) {
    console.error("follow-up not queued", err);
  }
}

export type QuizState = { ok?: boolean; error?: string; emailed?: boolean };

/** Sends the full "Where should I move?" report: every country ranked, with the reasons. Saved to the account too. */
export async function emailQuiz(_prev: QuizState, fd: FormData): Promise<QuizState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 3000);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const n = nameFrom(fd);
  if (n.error) return { error: n.error };
  const { cleanAnswers, rankCountries } = await import("@/lib/tools/quiz");
  const answers = cleanAnswers(get("answers"));
  if (!answers) return { error: "Something went wrong. Please answer the questions again." };
  const ranked = rankCountries(answers);
  const lead = await prisma.lead.create({
    data: {
      kind: "QUIZ", email, name: n.name, updatesConsent: true, toCountry: ranked[0]?.slug ?? null,
      notes: ranked.map((c, i) => `${i + 1}. ${c.name} ${c.score}%`).join("\n").slice(0, 1500),
      sourcePath: sourcePath(fd), ipHash: s.ip,
    },
  });
  await saveQuizToAccount(email, answers, ranked);
  const { quizEmail } = await import("@/lib/email-templates");
  const emailed = await sendEmail(quizEmail(email, n.name!, ranked));
  if (emailed) await prisma.lead.update({ where: { id: lead.id }, data: { emailedAt: new Date() } });
  await followUpLater(email, "quiz", ranked.slice(0, 3).map((c) => c.slug));
  await syncContact(email, n.name);
  return { ok: true, emailed };
}

async function saveQuizToAccount(email: string, answers: unknown, ranked: { slug: string; name: string; score: number }[]) {
  const { currentReader } = await import("@/lib/reader");
  const r = await currentReader();
  if (!r || r.email !== email) return;
  await prisma.reader.update({ where: { id: r.id }, data: { quiz: { answers, top: ranked.slice(0, 5).map(({ slug, name, score }) => ({ slug, name, score })), at: new Date().toISOString() } as object } });
}

/** A signed-in reader's quiz is saved as soon as they finish it. */
export async function saveQuiz(raw: string): Promise<void> {
  const { currentReader } = await import("@/lib/reader");
  const r = await currentReader();
  if (!r) return;
  const { cleanAnswers, rankCountries } = await import("@/lib/tools/quiz");
  const answers = cleanAnswers(raw);
  if (!answers) return;
  await saveQuizToAccount(r.email, answers, rankCountries(answers));
}

/** Sends the visa finder report: every route that fits, with the official criteria and links. Saved to the account too. */
export async function emailVisa(_prev: QuizState, fd: FormData): Promise<QuizState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 3000);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const n = nameFrom(fd);
  if (n.error) return { error: n.error };
  const { cleanVisaAnswers, checkRoutes, VISA_COUNTRIES } = await import("@/lib/tools/visa-finder");
  let raw: Record<string, unknown> = {};
  try { raw = JSON.parse(get("answers")) as Record<string, unknown>; } catch {}
  const answers = cleanVisaAnswers(raw);
  if (!answers) return { error: "Something went wrong. Please answer the questions again." };
  const checked = checkRoutes(answers);
  const fits = checked.filter((c) => c.fit !== "no");
  const country = VISA_COUNTRIES[answers.country];
  const lead = await prisma.lead.create({
    data: {
      kind: "VISA", email, name: n.name, updatesConsent: true, toCountry: answers.country,
      notes: [`${country.name}: ${answers.situation}, ${answers.degree}, age ${answers.age}, ${answers.citizen}`, ...fits.map((c) => `${c.fit === "best" ? "Best" : "Also"}: ${c.route.name}`)].join("\n").slice(0, 1500),
      sourcePath: sourcePath(fd), ipHash: s.ip,
    },
  });
  await saveVisaToAccount(email, answers.country, country.name, fits.map((c) => c.route));
  const { visaEmail } = await import("@/lib/email-templates");
  const emailed = await sendEmail(visaEmail(email, n.name!, answers.country, country, checked));
  if (emailed) await prisma.lead.update({ where: { id: lead.id }, data: { emailedAt: new Date() } });
  await followUpLater(email, "visa", [answers.country]);
  await syncContact(email, n.name);
  return { ok: true, emailed };
}

async function saveVisaToAccount(email: string | null, country: string, countryName: string, routes: { name: string; url: string }[]) {
  const { currentReader } = await import("@/lib/reader");
  const r = await currentReader();
  if (!r || (email && r.email !== email)) return;
  await prisma.reader.update({ where: { id: r.id }, data: { visa: { country, countryName, routes: routes.slice(0, 8).map(({ name, url }) => ({ name, url })), at: new Date().toISOString() } } });
}

/** A signed-in reader's latest visa check is saved as soon as they see it. */
export async function saveVisa(raw: string): Promise<void> {
  const { cleanVisaAnswers, checkRoutes, VISA_COUNTRIES } = await import("@/lib/tools/visa-finder");
  let parsed: Record<string, unknown> = {};
  try { parsed = JSON.parse(raw) as Record<string, unknown>; } catch { return; }
  const a = cleanVisaAnswers(parsed);
  if (!a) return;
  await saveVisaToAccount(null, a.country, VISA_COUNTRIES[a.country].name, checkRoutes(a).filter((c) => c.fit !== "no").map((c) => c.route));
}
