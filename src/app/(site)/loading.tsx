import { Container } from "@/components/ui";

/** Shown instantly while the next page loads, so a tap always gets a visible response. */
export default function Loading() {
  return (
    <Container>
      <div role="status" aria-live="polite" className="animate-pulse py-6">
        <span className="sr-only">Loading…</span>
        <div className="h-4 w-40 rounded-full bg-slate-200" />
        <div className="mt-6 h-10 w-full max-w-2xl rounded-2xl bg-slate-200 sm:h-14" />
        <div className="mt-3 h-10 w-3/4 max-w-xl rounded-2xl bg-slate-200 sm:h-14" />
        <div className="mt-8 aspect-[16/9] w-full max-w-3xl rounded-3xl bg-slate-100" />
        <div className="mt-8 space-y-3">
          <div className="h-4 w-full max-w-3xl rounded-full bg-slate-100" />
          <div className="h-4 w-11/12 max-w-3xl rounded-full bg-slate-100" />
          <div className="h-4 w-4/5 max-w-3xl rounded-full bg-slate-100" />
        </div>
      </div>
    </Container>
  );
}
