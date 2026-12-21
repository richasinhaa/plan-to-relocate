import MarkdownIt from "markdown-it";

// Raw HTML is disabled: content is Markdown only, so nothing typed in the admin
// can inject scripts into public pages.
const md = new MarkdownIt({ html: false, linkify: true, typographer: true });

const defaultLinkOpen =
  md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx].attrGet("href") ?? "";
  if (/^https?:\/\//i.test(href)) {
    tokens[idx].attrSet("rel", "noopener");
    tokens[idx].attrSet("target", "_blank");
  } else if (href.startsWith("/go/")) {
    // Outbound partner link (affiliate or listing): must be marked as sponsored for search engines.
    tokens[idx].attrSet("rel", "sponsored nofollow noopener");
    tokens[idx].attrSet("target", "_blank");
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

// Give H2s stable ids so the table of contents can link to them.
md.renderer.rules.heading_open = (tokens, idx, options, _env, self) => {
  const token = tokens[idx];
  if (token.tag === "h2") {
    const inline = tokens[idx + 1];
    if (inline?.type === "inline") token.attrSet("id", slugify(inline.content));
  }
  return self.renderToken(tokens, idx, options);
};

export function renderMarkdown(src: string | null | undefined): string {
  return src ? md.render(src) : "";
}

export function headingsFromMarkdown(src: string): { id: string; text: string }[] {
  return src
    .split("\n")
    .filter((l) => l.startsWith("## "))
    .map((l) => l.slice(3).trim())
    .map((text) => ({ id: slugify(text), text }));
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function readingMinutes(src: string): number {
  return Math.max(1, Math.round(src.split(/\s+/).filter(Boolean).length / 230));
}
