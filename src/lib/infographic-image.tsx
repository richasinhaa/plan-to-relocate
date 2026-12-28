import { ImageResponse } from "next/og";
import type { Infographic } from "@/lib/infographics";
import { PIN_H, PIN_W, loadEmblem, loadFonts, loadLogo } from "@/lib/pin";

const NAVY = "#06213D";
const ORANGE = "#EA580C";

/** Smaller type when there is more to fit. */
function scale(n: number, big: number, small: number) {
  return n <= 3 ? big : n <= 5 ? Math.round((big + small) / 2) : small;
}


function titleSize(t: string) {
  const n = t.length;
  if (n <= 40) return 76;
  if (n <= 60) return 66;
  if (n <= 80) return 58;
  return 50;
}

function Body({ ig }: { ig: Infographic }) {
  if (ig.type === "stats") {
    // Up to three: one per row. More: two columns, so six still fit.
    const two = ig.items.length > 3;
    const w = two ? (PIN_W - 144 - 22) / 2 : PIN_W - 144;
    const fs = two ? 64 : 92;
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 22 }}>
        {ig.items.map((s, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", width: w, background: "white", borderRadius: 28, padding: two ? "26px 26px" : "26px 34px", boxShadow: "0 10px 30px rgba(2,30,57,0.10)", border: "2px solid #E2E8F0" }}>
            <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 800, fontSize: fs, color: ORANGE, lineHeight: 1 }}>{s.value}</div>
            <div style={{ display: "flex", marginTop: 12, fontWeight: 700, fontSize: two ? 28 : 32, color: NAVY, lineHeight: 1.2 }}>{s.label}</div>
            {s.note && <div style={{ display: "flex", marginTop: 6, fontWeight: 600, fontSize: two ? 22 : 24, color: "#64748B", lineHeight: 1.25 }}>{s.note}</div>}
          </div>
        ))}
      </div>
    );
  }
  if (ig.type === "steps") {
    const fs = scale(ig.items.length, 36, 30);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        {ig.items.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, flexShrink: 0, borderRadius: 999, background: ORANGE, color: "white", fontWeight: 700, fontSize: 32 }}>{i + 1}</div>
            <div style={{ display: "flex", flexDirection: "column", paddingTop: 6, width: PIN_W - 144 - 88 }}>
              <div style={{ display: "flex", fontWeight: 700, fontSize: fs, color: NAVY, lineHeight: 1.2 }}>{s.title}</div>
              {s.text && <div style={{ display: "flex", marginTop: 6, fontWeight: 600, fontSize: fs - 8, color: "#475569", lineHeight: 1.3 }}>{s.text}</div>}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (ig.type === "compare") {
    const fs = scale(ig.rows.length, 32, 27);
    const cell = { display: "flex", padding: "20px 22px", lineHeight: 1.25 } as const;
    return (
      <div style={{ display: "flex", flexDirection: "column", borderRadius: 28, overflow: "hidden", border: "2px solid #E2E8F0", background: "white" }}>
        <div style={{ display: "flex", background: NAVY, fontWeight: 700, fontSize: 28, letterSpacing: 2, textTransform: "uppercase" }}>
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
  const fs = scale(ig.items.length, 34, 28);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {ig.items.map((c, i) => (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 20, background: "white", borderRadius: 22, padding: "20px 26px", border: "2px solid #E2E8F0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, flexShrink: 0, borderRadius: 999, background: "#059669", color: "white", fontWeight: 700, fontSize: 26 }}>✓</div>
          <div style={{ display: "flex", fontWeight: 600, fontSize: fs, color: NAVY, lineHeight: 1.25, width: PIN_W - 144 - 52 - 60 }}>{c.text}</div>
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
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: "48px 72px 0" }}>
          <Body ig={ig} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "0 72px 56px" }}>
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
