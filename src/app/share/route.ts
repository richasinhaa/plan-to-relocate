import { storedImage, toJpeg } from "@/lib/image-store";
import { renderShareCard, verifyShareCard } from "@/lib/share-card";

export const dynamic = "force-dynamic";

const DESIGN = "share-1";

/** /share/?t=<title>&l=<label>&s=<signature>: the 1200×630 card for pages without their own photo. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const title = q.get("t") ?? "";
  const label = q.get("l") ?? "";
  if (!title || !verifyShareCard(title, label, q.get("s") ?? "")) return new Response("Not found", { status: 404 });
  const body = await storedImage(`${DESIGN}|${title}|${label}`, async () => toJpeg(await (await renderShareCard({ title, label })).arrayBuffer(), 86));
  return new Response(body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
}
