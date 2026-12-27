"use client";

import Image from "next/image";
import { useTrackWhen } from "@/lib/track";
import { Spinner } from "@/components/spinner";
import Link from "next/link";
import { useActionState, useState } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, Download, Gift } from "lucide-react";
import { Captcha } from "@/components/captcha";
import { Traps } from "@/components/leads";
import { getChecklist, type LeadState } from "@/lib/lead-actions";

export type MagnetInfo = { slug: string; title: string; blurb: string; pages: number; cover: string };

/**
 * "Get the free checklist" box: email in, PDF out. The download appears straight away and the checklist is also
 * emailed. Used in guides, city pages, tools and the checklist library.
 */
export function ChecklistOffer({
  magnet,
  headline,
  to,
  city,
  compact,
  className = "",
}: {
  magnet: MagnetInfo;
  headline?: string;
  to?: string;
  city?: string;
  compact?: boolean;
  className?: string;
}) {
  const [state, action, pending] = useActionState<LeadState, FormData>(getChecklist, {});
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "checklist", magnet: magnet.slug });
  const [started] = useState(() => Date.now());
  const path = usePathname();
  const id = `magnet-${magnet.slug}-${compact ? "c" : "f"}`;

  return (
    <aside
      aria-labelledby={`${id}-t`}
      className={`not-prose relative overflow-hidden rounded-3xl border border-orange-200/70 bg-linear-to-br from-orange-50 via-white to-amber-50 p-5 sm:p-7 ${className}`}
    >
      <div className={`flex gap-5 ${compact ? "items-center" : "flex-col sm:flex-row sm:items-center"}`}>
        <Image
          src={magnet.cover}
          alt=""
          width={120}
          height={155}
          unoptimized
          className={`shrink-0 rotate-[-4deg] rounded-md shadow-[0_14px_30px_-12px_rgb(2_30_57/0.55)] ring-1 ring-black/5 ${compact ? "hidden w-20 sm:block" : "w-24 sm:w-28"}`}
        />
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-orange-700">
            <Gift className="h-3.5 w-3.5" /> PDF · {magnet.pages} pages
          </p>
          <p id={`${id}-t`} className="mt-2 text-lg font-bold leading-snug text-navy-900 sm:text-xl">
            {headline ?? `Get the ${magnet.title}`}
          </p>
          {!compact && <p className="mt-1 text-sm text-slate-600">{magnet.blurb}</p>}

          {state.ok ? (
            <div className="mt-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> {state.emailed ? "Sent! Check your inbox, or download it now:" : "Here it is:"}
              </p>
              <a
                href={state.file}
                download
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
              >
                <Download className="h-4 w-4" /> Download the PDF
              </a>
            </div>
          ) : (
            <form action={action} className="relative mt-4">
              <Traps started={started} />
              <input type="hidden" name="magnet" value={magnet.slug} />
              <input type="hidden" name="source" value={path} />
              {to && <input type="hidden" name="to" value={to} />}
              {city && <input type="hidden" name="city" value={city} />}
              <label htmlFor={`${id}-n`} className="sr-only">Your first name</label>
              <label htmlFor={id} className="sr-only">Your email address</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id={`${id}-n`}
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="given-name"
                  placeholder="First name"
                  className="min-w-0 rounded-full border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 sm:w-36"
                />
                <input
                  id={id}
                  name="email"
                  type="email"
                  required
                  maxLength={200}
                  autoComplete="email"
                  placeholder="Your email address"
                  className="min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20"
                />
                <button
                  disabled={pending}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgb(234_88_12/0.9)] transition hover:bg-orange-600 disabled:opacity-60"
                >
                  {pending ? <Spinner /> : <Download className="h-4 w-4" aria-hidden />} {pending ? <span className="sr-only">Sending</span> : "Send me the PDF"}
                </button>
              </div>
              <Captcha reset={state} className="mt-2" />
              {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
              <p className="mt-2 text-xs text-slate-500">
                We&apos;ll email it to you, with our relocation newsletter. Unsubscribe any time.{" "}
                <Link href="/privacy-policy/" className="underline">Privacy</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </aside>
  );
}
