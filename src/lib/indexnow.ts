import { absoluteUrl, isIndexable, siteUrl } from "@/lib/site";

/**
 * IndexNow tells Bing, Yandex, Naver, Seznam and other participating search engines that a page is new or
 * changed, so it is recrawled within minutes. Bing's index also feeds ChatGPT search and Copilot.
 * The key is public by design: it is served at /<key>.txt to prove we own the site.
 */
export const INDEXNOW_KEY = "f34316d027f0c3476c7722dec49c256c";
/** IndexNow accepts up to 10,000 URLs in one request. */
const BATCH = 10_000;

/** Sends the URLs and reports what the endpoint said. 200 and 202 both mean accepted. */
export async function submitIndexNow(paths: string[]): Promise<{ sent: number; status: number | null; error?: string }> {
  const urls = [...new Set(paths.map((p) => (p.startsWith("http") ? p : absoluteUrl(p))))];
  if (!urls.length) return { sent: 0, status: null };
  const host = new URL(siteUrl()).host;
  let status: number | null = null;
  try {
    for (let i = 0; i < urls.length; i += BATCH) {
      const res = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: absoluteUrl(`/${INDEXNOW_KEY}.txt`), urlList: urls.slice(i, i + BATCH) }),
        signal: AbortSignal.timeout(10000),
      });
      status = res.status;
      if (!res.ok) return { sent: i, status, error: (await res.text().catch(() => "")).slice(0, 200) || res.statusText };
    }
    return { sent: urls.length, status };
  } catch (e) {
    return { sent: 0, status, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Fire-and-forget: never throws and never holds up the caller for more than a few seconds. */
export async function pingIndexNow(paths: string[]): Promise<void> {
  if (!isIndexable() || !paths.length || process.env.NODE_ENV !== "production") return;
  // A missed ping only means the engines find the change on their next normal crawl.
  await submitIndexNow(paths).catch(() => undefined);
}
