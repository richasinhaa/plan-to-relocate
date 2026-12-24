import { absoluteUrl, isIndexable, siteUrl } from "@/lib/site";

/**
 * IndexNow tells Bing, Yandex, Naver, Seznam and other participating search engines that a page is new or
 * changed, so it is recrawled within minutes. Bing's index also feeds ChatGPT search and Copilot.
 * The key is public by design: it is served at /<key>.txt to prove we own the site.
 */
export const INDEXNOW_KEY = "f34316d027f0c3476c7722dec49c256c";

/** Fire-and-forget: never throws and never holds up the caller for more than a few seconds. */
export async function pingIndexNow(paths: string[]): Promise<void> {
  if (!isIndexable() || !paths.length || process.env.NODE_ENV !== "production") return;
  try {
    const host = new URL(siteUrl()).host;
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: absoluteUrl(`/${INDEXNOW_KEY}.txt`), urlList: paths.map(absoluteUrl) }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // A missed ping only means the engines find the change on their next normal crawl.
  }
}
