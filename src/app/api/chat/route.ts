import OpenAI from "openai";
import { loadGuides, search } from "@/lib/chat/guides";
import { excerptsBlock, systemPrompt } from "@/lib/chat/prompt";
import { ipHash } from "@/lib/visitor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Fast, low-cost model for chat. Override with OPENAI_MODEL in the environment without a code change.
const MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";
// Reasoning effort keeps replies quick. Set OPENAI_REASONING_EFFORT="off" for a model that does not take it.
const EFFORT = (process.env.OPENAI_REASONING_EFFORT || "low") as OpenAI.ReasoningEffort | "off";
const MAX_HISTORY = 12; // messages kept from the conversation
const MAX_CHARS = 1000; // per visitor message
const WINDOW_MS = 10 * 60 * 1000;
const PER_WINDOW = 25; // messages per visitor per window

// Simple per-process rate limit keyed on a one-way IP hash. Railway runs one instance, so this is enough to stop
// someone running up the API bill; move it to the database if the site ever runs several instances.
const recent = new Map<string, number[]>();
function limited(key: string): boolean {
  const now = Date.now();
  const list = (recent.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  recent.set(key, list);
  if (recent.size > 5000) for (const [k, v] of recent) if (!v.some((t) => now - t < WINDOW_MS)) recent.delete(k);
  return list.length > PER_WINDOW;
}

type Incoming = { role: "user" | "assistant"; content: string };

function parse(body: unknown): Incoming[] | null {
  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || !raw.length) return null;
  const msgs: Incoming[] = [];
  for (const m of raw.slice(-MAX_HISTORY)) {
    const role = (m as Incoming)?.role;
    const content = (m as Incoming)?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim()) return null;
    msgs.push({ role, content: content.slice(0, role === "user" ? MAX_CHARS : 4000) });
  }
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  return msgs;
}

const text = (s: string, status = 200) => new Response(s, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) return text("The chat is taking a nap right now. Try the search instead! 🧭", 503);

  let msgs: Incoming[] | null = null;
  try {
    msgs = parse(await req.json());
  } catch {
    msgs = null;
  }
  if (!msgs) return text("Hmm, that message got lost in transit. Try again?", 400);

  const key = (await ipHash()) ?? "anon";
  if (limited(key)) return text("Whoa, you're moving faster than a connecting flight at Heathrow! ✈️ Give me a few minutes to catch my breath, then ask away.", 429);

  const guides = await loadGuides();
  // Search on the latest question plus the one before it, so follow-ups like "and the rent there?" keep their context.
  const userTurns = msgs.filter((m) => m.role === "user").map((m) => m.content);
  const query = userTurns.slice(-2).join(" ");
  let hits = search(guides, userTurns[userTurns.length - 1], 5);
  if (hits.length < 3) {
    const more = search(guides, query, 5).filter((h) => !hits.some((x) => x.guide.url === h.guide.url));
    hits = [...hits, ...more].slice(0, 5);
  }

  const last = msgs[msgs.length - 1];
  // The system prompt goes first and is identical for every visitor, so OpenAI's automatic prompt caching reuses it.
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt(guides) },
    ...msgs.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
    {
      role: "user",
      content: [
        { type: "text", text: excerptsBlock(hits) },
        { type: "text", text: last.content },
      ],
    },
  ];

  const client = new OpenAI();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let sent = false;
      let refused = false;
      try {
        const completion = await client.chat.completions.create(
          {
            model: MODEL,
            max_completion_tokens: 4000,
            ...(EFFORT !== "off" && { reasoning_effort: EFFORT }),
            prompt_cache_key: "atlas-chat",
            safety_identifier: key, // one-way IP hash: lets OpenAI flag abuse without any personal data
            messages,
            stream: true,
          },
          { signal: req.signal },
        );
        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta;
          if (delta?.content) {
            controller.enqueue(encoder.encode(delta.content));
            sent = true;
          }
          if (delta?.refusal) refused = true;
        }
        if (refused && !sent) {
          controller.enqueue(encoder.encode("That one's outside my suitcase, I'm afraid! Ask me about cities, costs, visas or planning your move and I'm all yours. 🧳"));
        }
      } catch (err) {
        if (!req.signal.aborted) {
          console.error("chat error", err instanceof OpenAI.APIError ? `${err.status} ${err.message}` : err);
          controller.enqueue(
            encoder.encode(
              sent ? "\n\n…and my connection dropped mid-sentence. Ask again?" : "Turbulence! ✈️ I couldn't reach my notes just now. Give it another go in a moment.",
            ),
          );
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
