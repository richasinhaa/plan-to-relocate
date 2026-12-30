import { createHmac, timingSafeEqual } from "node:crypto";
import { ImageResponse } from "next/og";
import { loadEmblem, loadFonts, loadLogo } from "@/lib/pin";

/** The 1200×630 card Google Discover, search and social sites show for a page without its own photo. */
export const SHARE_W = 1200;
export const SHARE_H = 630;

// Signed so the card can only be drawn with titles our own pages ask for, never with any text someone puts in a link.
const secret = () => process.env.AUTH_SECRET ?? "plantorelocate-share-card";
const sign = (title: string, label: string) => createHmac("sha256", secret()).update(`${title}\n${label}`).digest("base64url").slice(0, 16);

export function shareCardPath(title: string, label: string) {
  const q = new URLSearchParams({ t: title.slice(0, 140), l: label.slice(0, 40) });
  q.set("s", sign(q.get("t")!, q.get("l")!));
  return `/share/?${q.toString()}`;
}

export function verifyShareCard(title: string, label: string, sig: string) {
  const want = Buffer.from(sign(title, label));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

function titleSize(t: string) {
  const n = t.length;
  if (n <= 30) return 84;
  if (n <= 50) return 72;
  if (n <= 75) return 62;
  if (n <= 100) return 54;
  return 46;
}

export async function renderShareCard(opts: { title: string; label: string }) {
  const [f, wordmark, mark] = await Promise.all([loadFonts(), loadLogo(), loadEmblem()]);
  const size = titleSize(opts.title);
  return new ImageResponse(
    (
      <div style={{ width: SHARE_W, height: SHARE_H, display: "flex", position: "relative", background: "linear-gradient(150deg, #0B2A4A 0%, #061A30 55%, #03101F 100%)", fontFamily: "Inter" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mark} width={620} height={519} alt="" style={{ position: "absolute", top: 60, right: -90, opacity: 0.2 }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: SHARE_W, height: SHARE_H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 72px" }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", alignItems: "center", background: "#EA580C", color: "white", fontWeight: 700, fontSize: 24, letterSpacing: 3, textTransform: "uppercase", padding: "13px 28px", borderRadius: 999 }}>
              {opts.label}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: 900 }}>
            <div style={{ display: "flex", width: 96, height: 9, borderRadius: 9, background: "#F59E0B", marginBottom: 28 }} />
            <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 800, fontSize: size, lineHeight: 1.05, width: 900, flexWrap: "wrap", letterSpacing: -size * 0.025, color: "white" }}>
              {opts.title}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 76, height: 76, borderRadius: 999, background: "white" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mark} width={62} height={52} alt="" />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={wordmark} height={40} width={189} alt="" />
          </div>
        </div>
      </div>
    ),
    { width: SHARE_W, height: SHARE_H, fonts: f },
  );
}
