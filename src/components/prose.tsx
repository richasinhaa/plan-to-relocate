import { renderMarkdown } from "@/lib/markdown";
import { livePaths, unlinkDead } from "@/lib/live-links";

export async function Prose({ markdown, className }: { markdown: string | null | undefined; className?: string }) {
  const live = await livePaths();
  return <div className={`prose-ptr ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: renderMarkdown(unlinkDead(markdown ?? "", live)) }} />;
}
