"use client";

import Link from "next/link";
import { Spinner } from "@/components/spinner";
import Image from "next/image";
import { ArrowUp, ArrowUpRight, Banknote, BookOpen, ChevronDown, ClipboardCheck, Laptop, Mail, Route, PiggyBank, RotateCcw, Send, Shuffle, Users, Wallet, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Rich, safeHref } from "./rich-text";

type Msg = { role: "user" | "assistant"; content: string; at?: number }; // at: when sent, shown in the visitor's local time

const STORE = "ptr_romi_chat";

const GREETINGS = [
  "I've read every guide on this site, so ask me anything about cities, costs, visas or planning your move.",
  "Thinking about a move? Tell me where you're dreaming of, and I'll point you to the guide with the details.",
  "Your relocation sidekick: tell me where you're moving and I'll show you where you are in the journey and what comes next.",
];

type Suggestion = { icon: LucideIcon; label: string; q: string };
const SUGGESTIONS: Suggestion[] = [
  { icon: Route, label: "Where do I start?", q: "I'm moving to Canada. Where do I start?" },
  { icon: ClipboardCheck, label: "Make my move plan", q: "Can you help me make a plan for my move?" },
  { icon: Wallet, label: "Cost of living", q: "What does it really cost to live in Lisbon?" },
  { icon: Laptop, label: "Remote-work cities", q: "Which cities are best for remote workers?" },
  { icon: PiggyBank, label: "Budget my move", q: "How do I budget for an international move?" },
  { icon: Users, label: "Moving with family", q: "Dubai or Singapore for a young family?" },
  { icon: BookOpen, label: "Moving checklist", q: "What should I do 3 months before moving abroad?" },
  { icon: Banknote, label: "Salary vs rent", q: "Is London affordable on a mid-level salary?" },
];

const SURPRISES = [
  "Surprise me: pick a city I've probably never considered and sell it to me!",
  "If I could move anywhere next month, where would you send me and why?",
  "Give me one surprising fact from your guides that most movers don't know.",
  "What's the most underrated city on this site?",
  "Play matchmaker: ask me three quick questions and recommend a city.",
];

const THINKING = [
  "Checking the departure board…",
  "Rummaging through my guidebooks…",
  "Folding the map back up…",
  "Asking the locals…",
  "Converting currencies in my head…",
  "Finding the right page in my passport…",
  "Stamping your boarding pass…",
];

/** Random conversation id; falls back for older browsers without crypto.randomUUID. */
const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (Math.random() * 16) >> (+c / 4)).toString(16));

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const sample = <T,>(a: T[], n: number) => [...a].sort(() => Math.random() - 0.5).slice(0, n);

/** Romi's portrait (owner-supplied mascot art), cropped to a circle. */
function Avatar({ size, className = "" }: { size: number; className?: string }) {
  return (
    <Image
      src={size > 40 ? "/brand/romi/romi-192.webp" : "/brand/romi/romi-96.webp"}
      alt=""
      width={size}
      height={size}
      unoptimized
      className={`shrink-0 rounded-full bg-white object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/** Pulls Romi's [[email:Place]] marker out of a reply; also hides a half-streamed marker. */
function splitOffer(text: string): { text: string; location: string | null; contactUs: boolean } {
  let location: string | null = null;
  let contactUs = false;
  const out = text
    .replace(/\[\[gap:[^\]\n]*\]\]/g, "")
    .replace(/\[\[contact\]\]/g, () => {
      contactUs = true;
      return "";
    })
    .replace(/\[\[email:\s*([^\]\n]{1,80})\]\]/g, (_, loc: string) => {
      location = loc.trim();
      return "";
    })
    .replace(/\[\[[^\]\n]*\]?$/, "")
    .trimEnd();
  return { text: out, location, contactUs };
}

/** "Message the team" form, shown when Romi offers to pass on an enquiry. */
function ContactCard({ conversationId, contact, onDone }: { conversationId: () => string; contact: Contact; onDone: (state: Offer, contact?: Contact) => void }) {
  const [name, setName] = useState(contact.name);
  const [email, setEmail] = useState(contact.email);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setError("");
    const website = String(new FormData(e.currentTarget).get("website") ?? "");
    try {
      const res = await fetch("/api/chat/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: conversationId(), name, email, message, website, path: window.location.pathname }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setState("sent");
      onDone("sent", { name, email });
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  if (state === "sent")
    return (
      <div className="romi-pop mt-3 flex gap-2.5 rounded-2xl bg-emerald-50 p-3 text-[13px] leading-snug text-emerald-900 ring-1 ring-emerald-200">
        <Send className="mt-0.5 h-4 w-4 shrink-0" />
        <p>Message sent, {name.split(" ")[0]}! A real person on our team will reply to <strong>{email}</strong>, usually within a couple of working days.</p>
      </div>
    );

  const input = "romi-field w-full rounded-xl border-0 bg-slate-50 px-3 py-2 text-base text-navy-900 ring-1 ring-slate-200 sm:text-[14px] outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-navy-900/20 focus-visible:outline-none";
  return (
    <form onSubmit={submit} className="romi-pop mt-3 space-y-2 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center gap-2.5 pb-1">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy-900/5 text-navy-900">
          <Send className="h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="text-[13.5px] font-semibold text-navy-900">Message the PlanToRelocate team</p>
          <p className="text-[12px] text-slate-500">A real person replies by email</p>
        </div>
      </div>
      <input name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" autoComplete="name" maxLength={80} required className={input} />
      <input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" aria-label="Your email" autoComplete="email" maxLength={200} required className={input} />
      <textarea name="message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" aria-label="Your message" rows={3} maxLength={3000} required className={`${input} resize-none`} />
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {error && <p role="alert" className="text-[12.5px] text-red-700">{error}</p>}
      <div className="flex items-center gap-2 pt-0.5">
        <button disabled={state === "sending"} className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-navy-700 disabled:opacity-60">
          {state === "sending" && <Spinner />}
          {state === "sending" ? <span className="sr-only">Sending</span> : "Send message"}
        </button>
        <button type="button" onClick={() => onDone("dismissed")} className="rounded-full px-3 py-2 text-[13px] font-medium text-slate-500 hover:bg-slate-100">
          Not now
        </button>
      </div>
      <p className="text-[11px] leading-snug text-slate-400">
        Used only to reply to you. <Link href="/privacy-policy/" className="underline hover:text-slate-600">Privacy policy</Link>
      </p>
    </form>
  );
}

type Offer = "sent" | "dismissed";
type Contact = { name: string; email: string };

/** "Want more on Lisbon in your inbox?" form, shown under the reply that offered it. */
function EmailCard({
  location,
  conversationId,
  contact,
  onDone,
}: {
  location: string;
  conversationId: string | null;
  contact: Contact;
  onDone: (state: Offer, contact?: Contact) => void;
}) {
  const [name, setName] = useState(contact.name);
  const [email, setEmail] = useState(contact.email);
  const [place, setPlace] = useState(location);
  const [updates, setUpdates] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setError("");
    const website = String(new FormData(e.currentTarget).get("website") ?? "");
    try {
      const res = await fetch("/api/chat/lead/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, name, email, location: place, updates, website }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setState("sent");
      onDone("sent", { name, email });
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="romi-pop mt-3 flex gap-2.5 rounded-2xl bg-emerald-50 p-3 text-[13px] leading-snug text-emerald-900 ring-1 ring-emerald-200">
        <Mail className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Done, {name.split(" ")[0]}! More on <strong>{place}</strong> and your checklist are on their way to <strong>{email}</strong>. Check your inbox (and spam folder, just in case).
        </p>
      </div>
    );
  }

  const input = "romi-field w-full rounded-xl border-0 bg-slate-50 px-3 py-2 text-base text-navy-900 ring-1 ring-slate-200 sm:text-[14px] outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-navy-900/20 focus-visible:outline-none";
  return (
    <form onSubmit={submit} className="romi-pop mt-3 space-y-2 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center gap-2.5 pb-1">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-50 text-orange-600">
          <Mail className="h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="text-[13.5px] font-semibold text-navy-900">More on {place || "this place"}, by email</p>
          <p className="text-[12px] text-slate-500">Plus a printable moving checklist 🎁</p>
        </div>
      </div>
      <input name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" autoComplete="name" maxLength={80} required className={input} />
      <input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Your email" autoComplete="email" maxLength={200} required className={input} />
      <input name="location" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="City or country" aria-label="Place you want more on" maxLength={80} required className={input} />
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <label className="flex items-center gap-2 pt-0.5 text-[12.5px] text-slate-600">
        <input type="checkbox" checked={updates} onChange={(e) => setUpdates(e.target.checked)} className="h-3.5 w-3.5 accent-orange-600" />
        Also send me new guides and checklists
      </label>
      {error && <p className="text-[12.5px] text-red-700">{error}</p>}
      <div className="flex items-center gap-2 pt-1">
        <button type="submit" disabled={state === "sending"} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-navy-700 disabled:bg-slate-300">
          {state === "sending" && <Spinner />}
          {state === "sending" ? <span className="sr-only">Sending</span> : "Send it my way"}
        </button>
        <button type="button" onClick={() => onDone("dismissed")} className="rounded-xl px-3 py-2 text-[13px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-navy-900">
          No thanks
        </button>
      </div>
      <p className="text-[11px] leading-snug text-slate-400">
        Used only to send what you asked for (and updates if ticked). <Link href="/privacy-policy/" className="underline hover:text-slate-600">Privacy policy</Link>
      </p>
    </form>
  );
}

/** Guides linked in a reply, shown as tappable cards under it. */
function GuideCards({ text }: { text: string }) {
  const seen = new Set<string>();
  const links: { title: string; href: string }[] = [];
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    const href = safeHref(m[2]);
    if (!href || seen.has(href) || !/^\/[^/]+\/[^/]+\/$/.test(href)) continue; // guide URLs look like /pillar/slug/
    seen.add(href);
    links.push({ title: m[1], href });
  }
  if (!links.length) return null;
  return (
    <div className="mt-2.5 flex flex-col gap-1.5">
      {links.slice(0, 3).map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="group flex items-center gap-2.5 rounded-xl bg-white p-2 pr-3 text-[13px] font-medium text-navy-900 ring-1 ring-slate-200 transition hover:ring-orange-300 hover:shadow-sm"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-orange-50 text-orange-600">
            <BookOpen className="h-3.5 w-3.5" />
          </span>
          <span className="line-clamp-1 flex-1">{l.title}</span>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange-600" />
        </Link>
      ))}
    </div>
  );
}

export function RomiChat() {
  const [open, setOpen] = useState(false);
  // On phones the chat is a full-screen sheet sized to the visible area, so the keyboard never pushes it around.
  const [sheet, setSheet] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia("(max-width: 639px)");
    const vv = window.visualViewport;
    const update = () => setSheet(mq.matches ? { top: vv?.offsetTop ?? 0, height: vv?.height ?? window.innerHeight } : null);
    const frame = requestAnimationFrame(update);
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    mq.addEventListener("change", update);
    // Stop the page behind scrolling on phones while the chat is open.
    const html = document.documentElement;
    const prev = html.style.overflow;
    if (mq.matches) html.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(frame);
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      mq.removeEventListener("change", update);
      html.style.overflow = prev;
    };
  }, [open]);
  const [greeting, setGreeting] = useState(GREETINGS[0]);
  const [chips, setChips] = useState(SUGGESTIONS.slice(0, 4));
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [offers, setOffers] = useState<Record<number, Offer>>({}); // email offers answered, by message index
  const [contact, setContact] = useState<Contact>({ name: "", email: "" });
  const [thinking, setThinking] = useState(THINKING[0]);
  const [nudge, setNudge] = useState(false);
  // Phones: the chat covers the page, so tapping a link closes it and offers a way back.
  const [resume, setResume] = useState(false);
  useEffect(() => {
    if (!resume) return;
    const t = setTimeout(() => setResume(false), 15_000);
    return () => clearTimeout(t);
  }, [resume]);
  function onPanelClick(e: React.MouseEvent) {
    const a = (e.target as HTMLElement).closest("a");
    if (!a || a.target === "_blank" || !window.matchMedia("(max-width: 639px)").matches) return;
    setOpen(false);
    setResume(true);
  }
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);
  const convoId = useRef<string | null>(null); // one id per conversation, so the admin Chats inbox can group messages

  const restored = useRef(false);

  // Nudge first-time visitors after a few seconds (once per tab session).
  useEffect(() => {
    if (sessionStorage.getItem(`${STORE}_seen`)) return;
    const t = setTimeout(() => setNudge(true), 6000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ msgs: msgs.slice(-20), id: convoId.current, offers, contact }));
    } catch {}
  }, [msgs, offers, contact]);

  // Keep the start of Romi's reply in view: follow the reply as it streams in, but once it is taller than the
  // chat, stop with its first line at the top so the visitor reads it from the beginning.
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const lastIdx = msgs.length - 1;
    const bottom = box.scrollHeight - box.clientHeight;
    const reply = msgs[lastIdx]?.role === "assistant" ? box.querySelector<HTMLElement>(`[data-msg="${lastIdx}"]`) : null;
    const target = reply ? Math.min(bottom, reply.offsetTop - 12) : bottom;
    if (box.scrollTop < target - 2) box.scrollTo({ top: target, behavior: "smooth" });
  }, [msgs, busy, offers]);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setThinking(pick(THINKING)), 1800);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function toggle() {
    setResume(false);
    if (open) return setOpen(false);
    // First open in this page view: restore the tab's conversation and pick a greeting (client-only, after hydration).
    if (!restored.current) {
      restored.current = true;
      setGreeting(pick(GREETINGS));
      setChips([SUGGESTIONS[0], ...sample(SUGGESTIONS.slice(1), 3)]);
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null");
        if (Array.isArray(saved?.msgs)) setMsgs(saved.msgs);
        if (typeof saved?.id === "string") convoId.current = saved.id;
        if (saved?.offers && typeof saved.offers === "object") setOffers(saved.offers);
        if (typeof saved?.contact?.email === "string") setContact(saved.contact);
      } catch {}
    }
    setNudge(false);
    sessionStorage.setItem(`${STORE}_seen`, "1");
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const history: Msg[] = [...msgs, { role: "user", content: q, at: Date.now() }];
    setMsgs([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    setThinking(pick(THINKING));
    abort.current = new AbortController();
    try {
      const res = await fetch("/api/chat/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), conversationId: (convoId.current ??= newId()), path: window.location.pathname }),
        signal: abort.current.signal,
      });
      if (!res.body) throw new Error("no body");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      const replyAt = Date.now();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs([...history, { role: "assistant", content: acc, at: replyAt }]);
      }
      if (!acc.trim()) setMsgs([...history, { role: "assistant", content: "I seem to have lost my train of thought somewhere over the Atlantic. 🌊 Try asking again?" }]);
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setMsgs([...history, { role: "assistant", content: "Turbulence! ✈️ I couldn't connect just now. Check your signal and try again." }]);
      }
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  function reset() {
    abort.current?.abort();
    setMsgs([]);
    setOffers({});
    convoId.current = null;
    setGreeting(pick(GREETINGS));
    setChips([SUGGESTIONS[0], ...sample(SUGGESTIONS.slice(1), 3)]);
    inputRef.current?.focus();
  }

  const lastIsEmptyAssistant = busy && msgs.length > 0 && msgs[msgs.length - 1].role === "assistant" && !msgs[msgs.length - 1].content;

  return (
    <>
      {/* Launcher */}
      <div className={`fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6 print:hidden ${open ? "max-sm:hidden" : ""}`}>
        {resume && !open && (
          <button
            onClick={toggle}
            className="romi-pop flex items-center gap-2 rounded-full bg-navy-900 py-2 pl-3 pr-4 text-[13.5px] font-semibold text-white shadow-[0_12px_30px_-8px_rgba(2,30,57,0.5)] sm:hidden"
          >
            <ChevronDown className="h-4 w-4 rotate-180" /> Back to your chat with Romi
          </button>
        )}
        {nudge && !open && (
          <div className="romi-pop relative hidden w-64 rounded-2xl bg-white p-3.5 pr-8 text-[13.5px] leading-snug text-slate-700 shadow-[0_12px_40px_-8px_rgba(2,30,57,0.25)] ring-1 ring-black/5 sm:block">
            <button onClick={() => setNudge(false)} aria-label="Dismiss" className="absolute right-2 top-2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
              <X className="h-3.5 w-3.5" />
            </button>
            <button onClick={toggle} className="text-left">
              <span className="font-semibold text-navy-900">Planning a move?</span> Ask me about cities, costs or visas.
            </button>
          </div>
        )}
        <button
          onClick={toggle}
          aria-label={open ? "Close chat with Romi" : "Chat with Romi, the relocation assistant"}
          aria-expanded={open}
          className={`group relative flex items-center rounded-full bg-white shadow-[0_10px_30px_-6px_rgba(2,30,57,0.35)] ring-1 ring-black/5 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-6px_rgba(2,30,57,0.4)] active:translate-y-0 ${open ? "h-14 w-14 justify-center" : "gap-2.5 p-1.5 sm:pr-5"}`}
        >
          {open ? (
            <ChevronDown className="h-6 w-6 text-navy-900" />
          ) : (
            <>
              <span className="relative">
                <Avatar size={48} />
                {/* One dot at a time: green "online", or orange on larger screens while the greeting bubble is showing. */}
                <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white ${nudge ? "sm:hidden" : ""}`} />
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-[14px] font-semibold text-navy-900">Ask Romi</span>
                <span className="block text-[12px] text-slate-500">Relocation help, instantly</span>
              </span>
              {/* Phones hide the greeting bubble, so they don't get its dot either. */}
              {nudge && <span className="absolute -right-0.5 -top-0.5 hidden h-3 w-3 rounded-full bg-orange-500 ring-2 ring-white sm:block" />}
            </>
          )}
        </button>
      </div>

      {/* Panel */}
      {open && (
        <section
          role="dialog"
          aria-label="Chat with Romi"
          onClick={onPanelClick}
          style={sheet ? { top: sheet.top, height: sheet.height } : undefined}
          className="fixed inset-x-0 top-0 z-50 romi-pop flex h-dvh flex-col overflow-hidden bg-white sm:inset-x-auto sm:bottom-24 sm:right-6 sm:top-auto sm:z-40 sm:h-[min(680px,calc(100vh-8rem))] sm:w-[410px] sm:rounded-[28px] sm:shadow-[0_24px_80px_-12px_rgba(2,30,57,0.4)] sm:ring-1 sm:ring-black/5 print:hidden"
        >
          <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
            <span className="relative">
              <Avatar size={40} />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[15px] font-semibold text-navy-900">Romi</p>
              <p className="truncate text-[12px] text-slate-500">{busy ? "Typing…" : "Online · replies in seconds"}</p>
            </div>
            {msgs.length > 0 && (
              <button
                onClick={reset}
                aria-label="Clear chat and start again"
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-navy-900"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear chat
              </button>
            )}
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-navy-900">
              <X className="h-5 w-5" />
            </button>
          </header>

          <div ref={scroller} className="relative flex-1 overflow-y-auto overscroll-contain text-[14.5px] leading-relaxed" aria-live="polite">
            {msgs.length === 0 ? (
              <div className="flex min-h-full flex-col bg-[radial-gradient(120%_60%_at_50%_0%,rgb(255_237_213/0.7),transparent_70%)] px-5 pb-5 pt-8">
                <div className="flex flex-col items-center text-center">
                  <Avatar size={76} className="shadow-lg ring-4 ring-white" />
                  <h2 className="mt-4 font-display text-[22px] font-bold text-navy-900">Hi, I&apos;m Romi 👋</h2>
                  <p className="mt-1.5 max-w-[30ch] text-[14px] leading-snug text-slate-600">{greeting}</p>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-2">
                  {chips.map((c) => (
                    <button
                      key={c.q}
                      onClick={() => send(c.q)}
                      className="group flex flex-col items-start gap-2 rounded-2xl bg-white p-3 text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-orange-200"
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-orange-50 text-orange-600 transition group-hover:bg-orange-600 group-hover:text-white">
                        <c.icon className="h-4 w-4" />
                      </span>
                      <span className="text-[13px] font-semibold leading-tight text-navy-900">{c.label}</span>
                      <span className="line-clamp-2 text-[12px] leading-snug text-slate-500">{c.q}</span>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => send(pick(SURPRISES))}
                  className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-slate-600 transition hover:bg-white hover:text-orange-700 hover:shadow-sm"
                >
                  <Shuffle className="h-3.5 w-3.5" /> Surprise me with a city
                </button>
                <button
                  onClick={() => setMsgs([{ role: "assistant", content: "Happy to put you in touch with the humans behind the guides! 🙌 Leave your details and a short message, and the team will reply by email.\n[[contact]]" }])}
                  className="mx-auto mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-slate-600 transition hover:bg-white hover:text-orange-700 hover:shadow-sm"
                >
                  <Send className="h-3.5 w-3.5" /> Contact the team
                </button>
              </div>
            ) : (
              <div className="space-y-4 px-4 py-5">
                {msgs.map((m, i) =>
                  m.role === "user" ? (
                    <Bubble key={i} idx={i} at={m.at} role="user">
                      {m.content}
                    </Bubble>
                  ) : m.content ? (
                    (() => {
                      const streaming = busy && i === msgs.length - 1;
                      const { text, location, contactUs } = splitOffer(m.content);
                      return (
                        <Bubble key={i} idx={i} at={streaming ? undefined : m.at} role="assistant">
                          <Rich text={text} />
                          {!streaming && <GuideCards text={text} />}
                          {!streaming && location && !offers[i] && (
                            <EmailCard
                              location={location}
                              conversationId={convoId.current}
                              contact={contact}
                              onDone={(state, c) => {
                                if (c) setContact(c);
                                // Keep the thank-you note on screen for a moment before the card is retired.
                                if (state === "sent") setTimeout(() => setOffers((o) => ({ ...o, [i]: state })), 6000);
                                else setOffers((o) => ({ ...o, [i]: state }));
                              }}
                            />
                          )}
                          {!streaming && contactUs && !offers[i] && (
                            <ContactCard
                              conversationId={() => (convoId.current ??= newId())}
                              contact={contact}
                              onDone={(state, c) => {
                                if (c) setContact(c);
                                if (state === "sent") setTimeout(() => setOffers((o) => ({ ...o, [i]: state })), 6000);
                                else setOffers((o) => ({ ...o, [i]: state }));
                              }}
                            />
                          )}
                          {offers[i] === "sent" && contactUs && (
                            <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700">
                              <Send className="h-3.5 w-3.5" /> Your message is with the team
                            </p>
                          )}
                          {offers[i] === "sent" && location && (
                            <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700">
                              <Mail className="h-3.5 w-3.5" /> More on {location} is on its way to your inbox
                            </p>
                          )}
                        </Bubble>
                      );
                    })()
                  ) : null,
                )}

                {lastIsEmptyAssistant && (
                  <Bubble role="assistant">
                    <span className="flex items-center gap-1 py-1" aria-label="Romi is typing">
                      <span className="romi-dot" />
                      <span className="romi-dot [animation-delay:0.15s]" />
                      <span className="romi-dot [animation-delay:0.3s]" />
                    </span>
                    <span className="mt-1 block text-[12px] italic text-slate-400">{thinking}</span>
                  </Bubble>
                )}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="px-3 pb-3 pt-2"
          >
            <div className="flex items-end gap-2 rounded-[22px] bg-slate-100 py-1.5 pl-4 pr-1.5 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-slate-300 focus-within:shadow-sm">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value.slice(0, 1000));
                  // Grow with the text, up to about five lines.
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                    e.currentTarget.style.height = "auto";
                  }
                }}
                rows={1}
                placeholder="Ask about a city, costs, visas…"
                aria-label="Your question for Romi"
                className="romi-field max-h-[120px] flex-1 resize-none bg-transparent py-2 text-base text-navy-900 sm:text-[15px] outline-none placeholder:text-slate-400 focus-visible:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-900 text-white transition hover:bg-orange-600 disabled:bg-slate-300"
              >
                <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.5} />
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] leading-snug text-slate-400">
              Romi can make mistakes, so check the linked guide. Chats are saved and processed by OpenAI.{" "}
              <Link href="/privacy-policy/" className="underline hover:text-slate-600">
                Privacy
              </Link>
            </p>
          </form>
        </section>
      )}
    </>
  );
}

/** Time a message was sent, in the visitor's own time zone and clock format. */
const clock = (at: number) => new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

function Bubble({ role, idx, at, children }: { role: "user" | "assistant"; idx?: number; at?: number; children: ReactNode }) {
  if (role === "user") {
    return (
      <div data-msg={idx} className="flex flex-col items-end">
        <div className="max-w-[82%] whitespace-pre-wrap rounded-[20px] rounded-br-md bg-navy-900 px-4 py-2.5 text-white">{children}</div>
        {at && <time className="mr-1 mt-1 text-[11px] text-slate-400">{clock(at)}</time>}
      </div>
    );
  }
  return (
    <div data-msg={idx} className="flex items-end gap-2">
      <Avatar size={28} className={at ? "mb-5" : "mb-0.5"} />
      <div className="flex min-w-0 max-w-[85%] flex-col items-start">
        <div className="min-w-0 max-w-full rounded-[20px] rounded-bl-md bg-slate-100 px-4 py-2.5 text-slate-800">{children}</div>
        {at && <time className="ml-1 mt-1 text-[11px] text-slate-400">{clock(at)}</time>}
      </div>
    </div>
  );
}
