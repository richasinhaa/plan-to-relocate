import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { prisma } from "@/lib/db";

/** Pinterest's recommended 2:3 pin. */
export const PIN_W = 1000;
export const PIN_H = 1500;

let fonts: Promise<{ name: string; data: Buffer; weight: 600 | 700 | 800; style: "normal" }[]> | null = null;
export const loadFonts = () =>
  (fonts ??= Promise.all([
    readFile(path.join(process.cwd(), "src/assets/fonts/bricolage-grotesque-latin-800-normal.woff")).then((data) => ({ name: "Bricolage", data, weight: 800 as const, style: "normal" as const })),
    readFile(path.join(process.cwd(), "src/assets/fonts/inter-latin-600-normal.woff")).then((data) => ({ name: "Inter", data, weight: 600 as const, style: "normal" as const })),
    readFile(path.join(process.cwd(), "src/assets/fonts/inter-latin-700-normal.woff")).then((data) => ({ name: "Inter", data, weight: 700 as const, style: "normal" as const })),
    // Extended Latin (₹ and other symbols the Latin subset lacks), used where a glyph is missing.
    readFile(path.join(process.cwd(), "src/assets/fonts/inter-latin-ext-600-normal.woff")).then((data) => ({ name: "InterExt", data, weight: 600 as const, style: "normal" as const })),
    readFile(path.join(process.cwd(), "src/assets/fonts/inter-latin-ext-700-normal.woff")).then((data) => ({ name: "InterExt", data, weight: 700 as const, style: "normal" as const })),
  ]));
let logo: Promise<string> | null = null;
export const loadLogo = () => (logo ??= readFile(path.join(process.cwd(), "public/brand/plantorelocate-wordmark-reversed.svg")).then((b) => `data:image/svg+xml;base64,${b.toString("base64")}`));
let emblem: Promise<string> | null = null;
export const loadEmblem = () => (emblem ??= readFile(path.join(process.cwd(), "public/brand/plantorelocate-emblem.svg")).then((b) => `data:image/svg+xml;base64,${b.toString("base64")}`));

/** The guide's image cropped to the pin shape, as a JPEG data URI (the renderer can't read WebP). */
async function background(mediaId: string | null | undefined): Promise<string | null> {
  if (!mediaId) return null;
  const m = await prisma.media.findUnique({ where: { id: mediaId }, select: { data: true } });
  if (!m?.data) return null;
  try {
    const jpg = await sharp(Buffer.from(m.data)).resize(PIN_W, PIN_H, { fit: "cover", position: "attention" }).jpeg({ quality: 84 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

function titleSize(t: string) {
  const n = t.length;
  if (n <= 32) return 100;
  if (n <= 50) return 88;
  if (n <= 70) return 76;
  if (n <= 90) return 66;
  return 58;
}

export async function renderPin(opts: { title: string; category: string; country?: string | null; imageId?: string | null }) {
  const [f, bg, wordmark, mark] = await Promise.all([loadFonts(), background(opts.imageId), loadLogo(), loadEmblem()]);
  const size = titleSize(opts.title);
  return new ImageResponse(
    (
      <div style={{ width: PIN_W, height: PIN_H, display: "flex", position: "relative", background: "linear-gradient(160deg, #0B2A4A 0%, #061A30 55%, #03101F 100%)", fontFamily: "Inter" }}>
        {bg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bg} width={PIN_W} height={PIN_H} alt="" style={{ position: "absolute", top: 0, left: 0, width: PIN_W, height: PIN_H, objectFit: "cover" }} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mark} width={760} height={636} alt="" style={{ position: "absolute", top: 170, left: 120, opacity: 0.22 }} />
        )}
        {/* Darkens the top for the label and the lower half for the title, leaving the photo clear in between. */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: PIN_W,
            height: PIN_H,
            display: "flex",
            background: "linear-gradient(180deg, rgba(3,16,31,0.62) 0%, rgba(3,16,31,0.08) 20%, rgba(3,16,31,0.10) 38%, rgba(3,16,31,0.78) 60%, rgba(3,16,31,0.96) 82%, rgba(3,16,31,0.98) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 0, left: 0, width: PIN_W, height: PIN_H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "70px 72px 76px" }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", alignItems: "center", background: "#EA580C", color: "white", fontWeight: 700, fontSize: 27, letterSpacing: 3, textTransform: "uppercase", padding: "15px 30px", borderRadius: 999, boxShadow: "0 10px 30px rgba(0,0,0,0.25)" }}>
              {opts.category}
            </div>
            {opts.country && (
              <div style={{ display: "flex", alignItems: "center", marginLeft: 14, background: "rgba(255,255,255,0.94)", color: "#06213D", fontWeight: 700, fontSize: 27, letterSpacing: 3, textTransform: "uppercase", padding: "15px 30px", borderRadius: 999, boxShadow: "0 10px 30px rgba(0,0,0,0.25)" }}>
                {opts.country}
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: PIN_W - 144 }}>
            <div style={{ display: "flex", width: 110, height: 10, borderRadius: 10, background: "#F59E0B", marginBottom: 34 }} />
            <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 800, fontSize: size, lineHeight: 1.04, width: PIN_W - 144, flexWrap: "wrap", letterSpacing: -size * 0.025, color: "white", textShadow: "0 4px 24px rgba(0,0,0,0.35)" }}>
              {opts.title}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 56, paddingTop: 36, borderTop: "2px solid rgba(255,255,255,0.18)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 104, height: 104, borderRadius: 999, background: "white" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mark} width={84} height={70} alt="" />
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={wordmark} height={50} width={236} alt="" />
              </div>
              <div style={{ display: "flex", alignItems: "center", background: "white", color: "#06213D", fontWeight: 700, fontSize: 28, padding: "16px 30px", borderRadius: 999 }}>Read the guide →</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { width: PIN_W, height: PIN_H, fonts: f },
  );
}

