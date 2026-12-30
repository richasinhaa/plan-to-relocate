import type { MetadataRoute } from "next";
import { absoluteUrl, isIndexable } from "@/lib/site";

export const dynamic = "force-dynamic";

const PRIVATE = ["/admin/", "/api/", "/search/", "/go/"];
const AI_AGENTS = [
  "OAI-SearchBot", "ChatGPT-User", "GPTBot",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Googlebot", "Bingbot",
  "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "Applebot", "Applebot-Extended", "DuckAssistBot", "MistralAI-User", "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      // Search and answer engines (ChatGPT, Perplexity, Gemini, Claude, Bing Copilot, Apple, and others) are
      // welcome to read and cite the guides. Listed by name so the intent is explicit.
      { userAgent: AI_AGENTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: [absoluteUrl("/sitemap.xml"), absoluteUrl("/news-sitemap.xml")],
  };
}
