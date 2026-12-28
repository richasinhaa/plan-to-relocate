"use client";

import { useState, useTransition } from "react";
import { pinGuideNow, type PinKind } from "../pinterest-actions";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** Save / Pin and Download for one guide, with its "Pinned n× · last <date>" line, updated the moment you pin. */
export function PinCardActions({ id, kind, img, board, connected, count, last }: { id: string; kind: PinKind; img: string; board: string; connected: boolean; count: number; last: string | null }) {
  const [n, setN] = useState(count);
  const [when, setWhen] = useState(last);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const mark = (at: string) => {
    setN((x) => x + 1);
    setWhen(at);
    setError(null);
  };
  const red = "flex-1 rounded-full bg-[#E60023] px-3 py-2 text-center text-xs font-semibold text-white disabled:opacity-60";
  return (
    <>
      <div className="flex gap-2 p-2.5">
        {connected ? (
          <button
            type="button"
            disabled={busy}
            className={red}
            onClick={() =>
              start(async () => {
                const r = await pinGuideNow(id, kind);
                if (r.ok) mark(r.at);
                else setError(r.error);
              })
            }
          >
            {busy ? "Pinning…" : n ? "Pin again" : "Pin"}
          </button>
        ) : (
          // Opens Pinterest's save page in a new tab (the route counts it); the card shows it straight away.
          <a href={`/admin/pinterest-save/?id=${id}&kind=${kind}`} target="_blank" rel="noopener noreferrer" className={red} onClick={() => mark(new Date().toISOString())}>
            {n ? "Save again" : "Save"}
          </a>
        )}
        <a href={img} download className="flex-1 rounded-full border border-slate-300 px-3 py-2 text-center text-xs font-semibold">Download</a>
      </div>
      <p className={`px-2.5 pb-2 text-[11px] ${n ? "font-semibold text-emerald-700" : "text-slate-400"}`}>
        {n ? `Pinned ${n}× · last ${when ? day(when) : ""}` : "Not pinned yet"} · Board: {board}
      </p>
      {error && <p className="px-2.5 pb-2 text-[11px] text-red-700">{error}</p>}
    </>
  );
}
