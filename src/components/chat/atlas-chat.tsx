"use client";

import Link from "next/link";
import { Compass, Dices, RotateCcw, SendHorizontal, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

type Msg = { role: "user" | "assistant"; content: string };

const STORE = "ptr_atlas_chat";

const GREETINGS = [
  "Hey there, future expat! 👋 I'm **Atlas**, your relocation sidekick. I've read every guide on this site so you don't have to (well, you should, they're good). Where are you dreaming of moving?",
  "Passport ready? 🛂 I'm **Atlas**. Ask me anything about cities, living costs, visas or planning the big move, and I'll point you to the guide that has the details.",
  "Well hello, wanderer! 🌍 I'm **Atlas**, the site's resident globe-trotter. Thinking about a move? Tell me where, or let me surprise you.",
];

const SUGGESTIONS = [
  "What does it really cost to live in Lisbon?",
  "Best cities for remote workers?",
  "How do I budget for an international move?",
  "Dubai or Singapore for a young family?",
  "What should I do 3 months before moving abroad?",
  "Which cities are best for Americans moving abroad?",
  "Is London affordable on a mid-level salary?",
  "How do I ship my stuff overseas?",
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

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const sample = <T,>(a: T[], n: number) => [...a].sort(() => Math.random() - 0.5).slice(0, n);

/** Only site-relative links are rendered as links: replies never send visitors off-site. */
const safeHref = (h: string) => (/^\/(?!\/)[\w\-/#?=&.%]*$/.test(h) ? h : null);

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const href = safeHref(m[2]);
      out.push(
        href ? (
          <Link key={`${key}-${i++}`} href={href} className="font-semibold text-orange-700 underline decoration-orange-300 underline-offset-2 hover:decoration-orange-700">
            {m[1]}
          </Link>
        ) : (
          m[1]
        ),
      );
    } else if (m[3]) {
      out.push(
        <strong key={`${key}-${i++}`} className="font-semibold text-navy-900">
          {m[3]}
        </strong>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const BULLET = /^\s*([-*•]|\d+\.)\s+/;

/** A deliberately tiny Markdown renderer: paragraphs, bullet lists, bold and internal links. */
function Rich({ text }: { text: string }) {
  // Group lines into runs of bullets and runs of plain text, so a list straight after a sentence still renders as a list.
  const groups: { list: boolean; lines: string[] }[] = [];
  for (const line of text.trim().split("\n")) {
    if (!line.trim()) {
      groups.push({ list: false, lines: [] });
      continue;
    }
    const list = BULLET.test(line);
    const g = groups[groups.length - 1];
    if (g && g.list === list && (list || g.lines.length)) g.lines.push(list ? line.replace(BULLET, "") : line);
    else groups.push({ list, lines: [list ? line.replace(BULLET, "") : line] });
  }
  return (
    <>
      {groups
        .filter((g) => g.lines.length)
        .map((g, gi) =>
          g.list ? (
            <ul key={gi} className="my-2 list-disc space-y-1 pl-5 first:mt-0 last:mb-0">
              {g.lines.map((l, li) => (
                <li key={li}>{inline(l, `${gi}-${li}`)}</li>
              ))}
            </ul>
          ) : (
            <p key={gi} className="my-2 first:mt-0 last:mb-0">
              {g.lines.map((l, li) => (
                <Fragment key={li}>
                  {li > 0 && <br />}
                  {inline(l, `${gi}-${li}`)}
                </Fragment>
              ))}
            </p>
          ),
        )}
    </>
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
    <div className="mt-2 flex flex-col gap-1.5">
      {links.slice(0, 3).map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="group flex items-center gap-2 rounded-xl border border-mist-200 bg-white px-3 py-2 text-[13px] font-medium text-navy-900 shadow-sm transition hover:border-orange-600 hover:shadow"
        >
          <span aria-hidden>📖</span>
          <span className="line-clamp-1 flex-1">{l.title}</span>
          <span aria-hidden className="text-orange-700 transition group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      ))}
    </div>
  );
}

export function AtlasChat() {
  const [open, setOpen] = useState(false);
  const [greeting, setGreeting] = useState(GREETINGS[0]);
  const [chips, setChips] = useState(SUGGESTIONS.slice(0, 3));
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(THINKING[0]);
  const [nudge, setNudge] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);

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
      sessionStorage.setItem(STORE, JSON.stringify({ msgs: msgs.slice(-20) }));
    } catch {}
  }, [msgs]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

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
    if (open) return setOpen(false);
    // First open in this page view: restore the tab's conversation and pick a greeting (client-only, after hydration).
    if (!restored.current) {
      restored.current = true;
      setGreeting(pick(GREETINGS));
      setChips(sample(SUGGESTIONS, 3));
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null");
        if (Array.isArray(saved?.msgs)) setMsgs(saved.msgs);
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
    const history: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    setThinking(pick(THINKING));
    abort.current = new AbortController();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: abort.current.signal,
      });
      if (!res.body) throw new Error("no body");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs([...history, { role: "assistant", content: acc }]);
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
    setGreeting(pick(GREETINGS));
    setChips(sample(SUGGESTIONS, 3));
    inputRef.current?.focus();
  }

  const lastIsEmptyAssistant = busy && msgs.length > 0 && msgs[msgs.length - 1].role === "assistant" && !msgs[msgs.length - 1].content;

  return (
    <>
      {/* Launcher */}
      <div className="fixed bottom-4 right-4 z-40 flex items-end gap-2 sm:bottom-6 sm:right-6 print:hidden">
        {nudge && !open && (
          <button
            onClick={toggle}
            className="atlas-pop mb-2 hidden max-w-[220px] rounded-2xl rounded-br-sm bg-white px-4 py-2.5 text-left text-sm text-navy-900 shadow-lg ring-1 ring-mist-200 sm:block"
          >
            Planning a move? <span className="font-semibold text-orange-700">Ask me anything</span> about cities, costs or visas 🌍
          </button>
        )}
        <button
          onClick={toggle}
          aria-label={open ? "Close chat with Atlas" : "Chat with Atlas, the relocation assistant"}
          aria-expanded={open}
          className="group relative grid h-14 w-14 place-items-center rounded-full bg-navy-900 text-white shadow-xl ring-4 ring-white transition hover:scale-105 hover:bg-navy-700 active:scale-95"
        >
          {open ? <X className="h-6 w-6" /> : <Compass className="h-7 w-7 transition-transform duration-700 group-hover:rotate-[360deg]" />}
          {!open && nudge && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-ping rounded-full bg-orange-600" />}
          {!open && nudge && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-orange-600 ring-2 ring-white" />}
        </button>
      </div>

      {/* Panel */}
      {open && (
        <section
          role="dialog"
          aria-label="Chat with Atlas"
          className="atlas-pop fixed inset-x-2 bottom-20 top-16 z-40 flex flex-col overflow-hidden rounded-3xl bg-sand-50 shadow-2xl ring-1 ring-navy-900/10 sm:inset-x-auto sm:bottom-24 sm:right-6 sm:top-auto sm:h-[min(640px,calc(100vh-8rem))] sm:w-[400px] print:hidden"
        >
          <header className="relative flex items-center gap-3 overflow-hidden bg-navy-900 px-4 py-3.5 text-white">
            <div aria-hidden className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[radial-gradient(closest-side,rgb(245_145_35/0.45),transparent)]" />
            <div className="relative grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-xl shadow-inner">🧭</div>
            <div className="relative min-w-0 flex-1">
              <p className="font-display text-base font-bold leading-tight">Atlas</p>
              <p className="flex items-center gap-1.5 truncate text-xs text-mist-200">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                {busy ? "Typing with jet lag…" : <>Relocation sidekick<span className="hidden sm:inline"> · bags packed</span></>}
              </p>
            </div>
            <button onClick={reset} title="Start a new trip" aria-label="Start a new conversation" className="relative rounded-full p-2 text-mist-200 transition hover:bg-white/10 hover:text-white">
              <RotateCcw className="h-4 w-4" />
            </button>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="relative rounded-full p-2 text-mist-200 transition hover:bg-white/10 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </header>

          <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-[14.5px] leading-relaxed" aria-live="polite">
            <Bubble role="assistant">
              <Rich text={greeting} />
            </Bubble>

            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2 pl-10">
                {chips.map((c) => (
                  <button
                    key={c}
                    onClick={() => send(c)}
                    className="rounded-full border border-navy-900/15 bg-white px-3 py-1.5 text-left text-[13px] text-navy-900 transition hover:-translate-y-0.5 hover:border-orange-600 hover:text-orange-700"
                  >
                    {c}
                  </button>
                ))}
                <button
                  onClick={() => send(pick(SURPRISES))}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-600 px-3 py-1.5 text-[13px] font-semibold text-white shadow transition hover:-translate-y-0.5"
                >
                  <Dices className="h-3.5 w-3.5" /> Surprise me
                </button>
              </div>
            )}

            {msgs.map((m, i) =>
              m.role === "user" ? (
                <Bubble key={i} role="user">
                  {m.content}
                </Bubble>
              ) : m.content ? (
                <Bubble key={i} role="assistant">
                  <Rich text={m.content} />
                  {!(busy && i === msgs.length - 1) && <GuideCards text={m.content} />}
                </Bubble>
              ) : null,
            )}

            {lastIsEmptyAssistant && (
              <Bubble role="assistant">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="atlas-plane" aria-hidden>
                    ✈️
                  </span>
                  <span className="italic">{thinking}</span>
                </span>
              </Bubble>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-navy-900/10 bg-white p-3"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white px-3 py-2 focus-within:border-navy-700 focus-within:ring-2 focus-within:ring-orange-600/30">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, 1000))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                placeholder="Ask about a city, costs, visas…"
                aria-label="Your question for Atlas"
                className="max-h-28 flex-1 resize-none bg-transparent py-1 text-[15px] outline-none focus-visible:outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-600 text-white transition hover:bg-orange-700 disabled:bg-slate-300"
              >
                <SendHorizontal className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 px-1 text-[11px] leading-snug text-slate-500">
              Atlas is an AI and can get things wrong: check the linked guide and official sources before you decide. Chats are sent to Anthropic to generate replies.
            </p>
          </form>
        </section>
      )}
    </>
  );
}

function Bubble({ role, children }: { role: "user" | "assistant"; children: ReactNode }) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-navy-900 px-3.5 py-2.5 text-white shadow-sm">{children}</div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2">
      <div aria-hidden className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-sm">
        🧭
      </div>
      <div className="min-w-0 max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-slate-800 shadow-sm ring-1 ring-navy-900/5">{children}</div>
    </div>
  );
}
