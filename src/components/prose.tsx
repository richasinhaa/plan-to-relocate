import { renderMarkdown } from "@/lib/markdown";

export function Prose({ markdown, className }: { markdown: string | null | undefined; className?: string }) {
  return <div className={`prose-ptr ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }} />;
}
