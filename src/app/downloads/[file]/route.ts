import { readFile } from "node:fs/promises";
import path from "node:path";
import { MAGNETS, magnetFile } from "@/lib/magnets";
import { checkKey } from "@/lib/signed";

export const dynamic = "force-dynamic";

/** /downloads/<checklist>.pdf?k=…: checklists are sent only with the key given after the name-and-email form. */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = MAGNETS.find((x) => magnetFile(x) === `/downloads/${file}`);
  if (!m) return new Response("Not found", { status: 404 });
  if (!checkKey(file, new URL(req.url).searchParams.get("k"))) {
    // Someone with an old or shared link: send them to the page where they can get it.
    return Response.redirect(new URL("/free-checklists/", req.url), 302);
  }
  const data = await readFile(path.join(process.cwd(), "private", "downloads", file));
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
