import { Loader2 } from "lucide-react";

/** Small spinning ring for buttons while they work. */
export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <Loader2 className={`${className} shrink-0 animate-spin`} aria-hidden />;
}
