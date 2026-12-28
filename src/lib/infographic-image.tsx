import { ImageResponse } from "next/og";
import type { Infographic } from "@/lib/infographics";
import { PIN_H, PIN_W, loadEmblem, loadFonts, loadLogo } from "@/lib/pin";

const NAVY = "#06213D";
const ORANGE = "#EA580C";

/** Smaller type when there is more to fit. */
function scale(n: number, big: number, small: number) {
  return n <= 3 ? big : n <= 5 ? Math.round((big + small) / 2) : small;
}

const INNER = PIN_W - 144;
/** Lines a text takes at a font size in a width (a slightly generous average glyph width, so we err on fitting). */
const lines = (t: string, fs: number, w: number, em = 0.56) => Math.max(1, Math.ceil((t.length * fs * em) / w));

/** Header height: title and subtitle as drawn. */
function headerHeight(ig: Infographic) {
  const ts = titleSize(ig.title);
  return 64 + 26 + 18 + lines(ig.title, ts, INNER, 0.6) * ts * 1.05 + (ig.subtitle ? 18 + lines(ig.subtitle, 30, INNER, 0.55) * 30 * 1.3 : 0) + 54;
}

/** Body height at scale k, by the same sizes Body uses. */
function bodyHeight(ig: Infographic, k: number) {
  if (ig.type === "stats") {
    const two = ig.items.length > 3;
    const w = two ? (INNER - 22) / 2 : INNER;
    const inner = w - (two ? 52 : 68) * k - 4;
    const vf = (two ? 64 : 92) * k, lf = (two ? 28 : 32) * k, nf = (two ? 22 : 24) * k;
    const card = (x: (typeof ig.items)[number]) => 52 * k + 4 + lines(x.value, vf, inner, 0.62) * vf + 12 * k + lines(x.label, lf, inner) * lf * 1.2 + (x.note ? 6 * k + lines(x.note, nf, inner) * nf * 1.25 : 0);
    const per = two ? 2 : 1;
    let h = 0;
    for (let i = 0; i < ig.items.length; i += per) h += Math.max(...ig.items.slice(i, i + per).map(card)) + (i ? 22 * k : 0);
    return h;
  }
  if (ig.type === "steps") {
    const fs = scale(ig.items.length, 36, 30) * k;
    const w = INNER - 88 * k;
    return ig.items.reduce((h, x, i) => h + (i ? 22 * k : 0) + Math.max(64 * k, 6 * k + lines(x.title, fs, w) * fs * 1.2 + (x.text ? 6 * k + lines(x.text, fs - 8 * k, w) * (fs - 8 * k) * 1.3 : 0)), 0);
  }
  if (ig.type === "compare") {
    const fs = scale(ig.rows.length, 32, 27) * k;
    const pad = 40 * k;
    const head = pad + Math.max(...ig.columns.map((c) => lines(c, 28 * k, 278 - 44 * k, 0.75))) * 28 * k * 1.25;
    return 4 + head + ig.rows.reduce((h, r) => h + pad + Math.max(lines(r.label, fs, 300 - 44 * k), lines(r.a, fs, 278 - 44 * k), lines(r.b, fs, 278 - 44 * k)) * fs * 1.25, 0);
  }
  const fs = scale(ig.items.length, 34, 28) * k;
  const w = INNER - 112 * k;
  return ig.items.reduce((h, x, i) => h + (i ? 16 * k : 0) + 44 * k + Math.max(40 * k, lines(x.text, fs, w) * fs * 1.25), 0);
}

/** The largest scale (1 down to 0.55) at which the body fits between the header and the footer. */
function fitScale(ig: Infographic) {
  const footer = 56 + 108 + 26 + 30;
  const room = PIN_H - headerHeight(ig) - 48 - footer - 24;
  for (let k = 1; k > 0.55; k -= 0.05) if (bodyHeight(ig, k) <= room) return k;
  return 0.55;
}


function titleSize(t: string) {
  const n = t.length;
  if (n <= 40) return 76;
  if (n <= 60) return 66;
  if (n <= 80) return 58;
  return 50;
}

function Body({ ig, k }: { ig: Infographic; k: number }) {
  const z = (n: number) => Math.round(n * k);
  if (ig.type === "stats") {
    // Up to three: one per row. More: two columns, so six still fit.
    const two = ig.items.length > 3;
    const w = two ? (INNER - 22) / 2 : INNER;
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 22, rowGap: z(22) }}>
        {ig.items.map((s, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", width: w, background: "white", borderRadius: 28, padding: `${z(26)}px ${z(two ? 26 : 34)}px`, boxShadow: "0 10px 30px rgba(2,30,57,0.10)", border: "2px solid #E2E8F0" }}>
            <div style={{ display: "flex", flexWrap: "wrap", fontFamily: "Bricolage", fontWeight: 800, fontSize: z(two ? 64 : 92), color: ORANGE, lineHeight: 1 }}>{s.value}</div>
            <div style={{ display: "flex", marginTop: z(12), fontWeight: 700, fontSize: z(two ? 28 : 32), color: NAVY, lineHeight: 1.2 }}>{s.label}</div>
            {s.note && <div style={{ display: "flex", marginTop: z(6), fontWeight: 600, fontSize: z(two ? 22 : 24), color: "#64748B", lineHeight: 1.25 }}>{s.note}</div>}
          </div>
        ))}
      </div>
    );
  }
  if (ig.type === "steps") {
    const fs = z(scale(ig.items.length, 36, 30));
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: z(22) }}>
        {ig.items.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: z(24) }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: z(64), height: z(64), flexShrink: 0, borderRadius: 999, background: ORANGE, color: "white", fontWeight: 700, fontSize: z(32) }}>{i + 1}</div>
            <div style={{ display: "flex", flexDirection: "column", paddingTop: z(6), width: INNER - z(88) }}>
              <div style={{ display: "flex", fontWeight: 700, fontSize: fs, color: NAVY, lineHeight: 1.2 }}>{s.title}</div>
              {s.text && <div style={{ display: "flex", marginTop: z(6), fontWeight: 600, fontSize: fs - z(8), color: "#475569", lineHeight: 1.3 }}>{s.text}</div>}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (ig.type === "compare") {
    const fs = z(scale(ig.rows.length, 32, 27));
    const cell = { display: "flex", padding: `${z(20)}px ${z(22)}px`, lineHeight: 1.25 } as const;
    return (
      <div style={{ display: "flex", flexDirection: "column", borderRadius: 28, overflow: "hidden", border: "2px solid #E2E8F0", background: "white" }}>
        <div style={{ display: "flex", background: NAVY, fontWeight: 700, fontSize: z(28), letterSpacing: 2, textTransform: "uppercase" }}>
          <div style={{ ...cell, width: 300 }} />
          <div style={{ ...cell, width: 278, color: "#FDBA74" }}>{ig.columns[0]}</div>
          <div style={{ ...cell, width: 278, color: "#7DD3FC" }}>{ig.columns[1]}</div>
        </div>
        {ig.rows.map((r, i) => (
          <div key={i} style={{ display: "flex", background: i % 2 ? "#F8FAFC" : "white", fontSize: fs }}>
            <div style={{ ...cell, width: 300, fontWeight: 700, color: NAVY }}>{r.label}</div>
            <div style={{ ...cell, width: 278, fontWeight: 600, color: "#1E293B" }}>{r.a}</div>
            <div style={{ ...cell, width: 278, fontWeight: 600, color: "#1E293B" }}>{r.b}</div>
          </div>
        ))}
      </div>
    );
  }
  const fs = z(scale(ig.items.length, 34, 28));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: z(16) }}>
      {ig.items.map((c, i) => (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: z(20), background: "white", borderRadius: 22, padding: `${z(20)}px ${z(26)}px`, border: "2px solid #E2E8F0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: z(40), height: z(40), flexShrink: 0, borderRadius: 999, background: "#059669", color: "white" }}>
            {/* A drawn tick: the fonts have no ✓, and Satori would fetch one from the web on every render. */}
            <svg width={z(22)} height={z(22)} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </div>
          <div style={{ display: "flex", fontWeight: 600, fontSize: fs, color: NAVY, lineHeight: 1.25, width: INNER - z(112) }}>{c.text}</div>
        </div>
      ))}
    </div>
  );
}

/** The infographic as a 1000×1500 image (Pinterest's 2:3), same content as the page. */
export async function renderInfographic(ig: Infographic) {
  const [fonts, wordmark, mark] = await Promise.all([loadFonts(), loadLogo(), loadEmblem()]);
  const ts = titleSize(ig.title);
  return new ImageResponse(
    (
      <div style={{ width: PIN_W, height: PIN_H, display: "flex", flexDirection: "column", background: "#F4F7FB", fontFamily: "Inter" }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "64px 72px 54px", background: "linear-gradient(160deg, #0B2A4A 0%, #061A30 60%, #03101F 100%)" }}>
          <div style={{ display: "flex", color: "#FDBA74", fontWeight: 700, fontSize: 26, letterSpacing: 5, textTransform: "uppercase" }}>At a glance</div>
          <div style={{ display: "flex", marginTop: 18, fontFamily: "Bricolage", fontWeight: 800, fontSize: ts, lineHeight: 1.05, letterSpacing: -ts * 0.02, color: "white", flexWrap: "wrap" }}>{ig.title}</div>
          {ig.subtitle && <div style={{ display: "flex", marginTop: 18, fontWeight: 600, fontSize: 30, lineHeight: 1.3, color: "#CBD5E1" }}>{ig.subtitle}</div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, overflow: "hidden", padding: "48px 72px 0" }}>
          <Body ig={ig} k={fitScale(ig)} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexShrink: 0, padding: "24px 72px 56px" }}>
          <div style={{ display: "flex", fontWeight: 600, fontSize: 22, color: "#64748B", marginBottom: 26 }}>{`Source: ${ig.source}${ig.asOf ? ` · As of ${ig.asOf}` : ""}`}</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: NAVY, borderRadius: 999, padding: "16px 34px 16px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 76, height: 76, borderRadius: 999, background: "white" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mark} width={60} height={50} alt="" />
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={wordmark} height={40} width={189} alt="" />
            </div>
            <div style={{ display: "flex", color: "white", fontWeight: 700, fontSize: 26 }}>plantorelocate.com</div>
          </div>
        </div>
      </div>
    ),
    { width: PIN_W, height: PIN_H, fonts },
  );
}
