import { cache } from "react";
import { publicPaths } from "@/lib/readiness";

/** Public paths that resolve right now, computed once per request. */
export const livePaths = cache(publicPaths);

/**
 * Internal links to pages that aren't live yet (e.g. a draft article) are rendered as plain text,
 * so readers never hit a 404. They become links automatically once the target is published.
 */
export function unlinkDead(markdown: string, live: Set<string>): string {
  return markdown.replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (whole, text: string, href: string) => {
    const path = href.split(/[?#]/)[0];
    const norm = path.endsWith("/") ? path : `${path}/`;
    return live.has(norm) || path.startsWith("/media/") || path.startsWith("/go/") ? whole : text;
  });
}
