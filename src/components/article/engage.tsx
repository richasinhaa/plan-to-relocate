"use client";

import { Captcha } from "@/components/captcha";
import Link from "next/link";
import { useActionState, useState, useSyncExternalStore, useTransition } from "react";
import { Check, CheckCircle2, Facebook, Heart, Link as LinkIcon, Linkedin, Mail, MessageCircle, Send, Share2 } from "lucide-react";
import { postComment, toggleLike, type CommentState } from "@/app/(site)/[pillar]/[slug]/engage-actions";

const pill =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-navy-700/40 hover:text-navy-900";

const likedKey = (id: string) => `ptr-liked:${id}`;
const storageEvents = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

/** The page HTML is the same for everyone (so it can be cached); whether *you* liked it is remembered in this browser. */
export function LikeButton({ articleId, initialCount }: { articleId: string; initialCount: number }) {
  const stored = useSyncExternalStore(storageEvents, () => localStorage.getItem(likedKey(articleId)) === "1", () => false);
  const [state, setState] = useState<{ liked: boolean; count: number } | null>(null);
  const [pending, start] = useTransition();
  const liked = state?.liked ?? stored;
  const count = state?.count ?? initialCount;
  return (
    <button
      type="button"
      aria-pressed={liked}
      disabled={pending}
      onClick={() => {
        const prev = { liked, count };
        setState({ liked: !liked, count: Math.max(0, count + (liked ? -1 : 1)) });
        start(async () => {
          const r = await toggleLike(articleId).catch(() => null);
          if (r) {
            try {
              if (r.liked) localStorage.setItem(likedKey(articleId), "1");
              else localStorage.removeItem(likedKey(articleId));
            } catch {}
          }
          setState(r ?? prev);
        });
      }}
      className={`${pill} ${liked ? "border-rose-200 bg-rose-50 text-rose-700 hover:text-rose-800" : ""}`}
    >
      <Heart className={`h-4 w-4 ${liked ? "fill-rose-500 text-rose-500" : ""}`} />
      {liked ? "Liked" : "Helpful"}
      <span className="tabular-nums text-slate-500">{count}</span>
    </button>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

/** Pinterest's mark, drawn simply: a red disc with a white "p". */
export function PinterestIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="12" fill="#E60023" />
      <text x="12" y="17.6" textAnchor="middle" fontSize="17" fontWeight="800" fontFamily="Georgia, serif" fill="#fff">p</text>
    </svg>
  );
}

const noop = () => () => {};
const canNativeShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

export function ShareButtons({ url, title, pinterest }: { url: string; title: string; pinterest?: string }) {
  const [copied, setCopied] = useState(false);
  const native = useSyncExternalStore(noop, canNativeShare, () => false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    ...(pinterest ? [{ label: "Pinterest", href: pinterest, icon: <PinterestIcon className="h-4 w-4" /> }] : []),
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`, icon: <MessageCircle className="h-4 w-4" /> },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icon: <Linkedin className="h-4 w-4" /> },
    { label: "X", href: `https://x.com/intent/post?url=${u}&text=${t}`, icon: <XIcon className="h-3.5 w-3.5" /> },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icon: <Facebook className="h-4 w-4" /> },
    { label: "Email", href: `mailto:?subject=${t}&body=${encodeURIComponent(`I thought this might help: ${url}`)}`, icon: <Mail className="h-4 w-4" /> },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {native && (
        <button type="button" data-track="share" className={pill} onClick={() => navigator.share({ title, url }).catch(() => {})}>
          <Share2 className="h-4 w-4" /> Share
        </button>
      )}
      {links.map((l) => (
        <a key={l.label} data-track="share" href={l.href} target="_blank" rel="noopener noreferrer nofollow" className={pill} aria-label={`Share on ${l.label}`}>
          {l.icon}
          <span className="max-sm:sr-only">{l.label}</span>
        </a>
      ))}
      <button
        type="button"
        data-track="share"
        className={pill}
        onClick={async () => {
          await navigator.clipboard?.writeText(url).catch(() => {});
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <LinkIcon className="h-4 w-4" />}
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

const input =
  "mt-1.5 block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 shadow-sm outline-none transition focus:border-navy-700 focus:ring-2 focus:ring-navy-700/15";

export function CommentForm({ articleId }: { articleId: string }) {
  const [state, action, pending] = useActionState<CommentState, FormData>(postComment, {});
  const [started] = useState(() => Date.now());
  if (state.ok)
    return (
      <div role="status" className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <CheckCircle2 className="h-6 w-6" />
        <p className="mt-2 font-semibold">Thank you. Your comment will appear here once it has been reviewed.</p>
      </div>
    );
  return (
    <form action={action} className="relative grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <input type="hidden" name="t" value={started} />
      <input type="hidden" name="articleId" value={articleId} />
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="text-sm font-medium text-slate-700">Name shown with your comment
        <input name="name" required maxLength={60} autoComplete="given-name" className={input} />
      </label>
      <label className="text-sm font-medium text-slate-700">Your comment or question
        <textarea name="body" required minLength={10} maxLength={2000} rows={4} className={input} />
      </label>
      <Captcha reset={state} />
      {state.error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-xs text-slate-500">
          Comments are reviewed before they appear. Please don&apos;t share personal details such as case numbers or passport details, and leave out links. See our{" "}
          <Link href="/privacy-policy/" className="underline">privacy policy</Link>.
        </p>
        <button disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-orange-500 px-6 py-2.5 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60">
          <Send className="h-4 w-4" /> {pending ? "Sending…" : "Post comment"}
        </button>
      </div>
    </form>
  );
}
