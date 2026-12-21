import { Container, PrimaryButton, SecondaryButton } from "@/components/ui";

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-orange-700">404</p>
      <h1 className="mt-2 text-4xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mx-auto mt-3 max-w-md text-slate-600">It may have moved, or the link may be wrong. Try searching, or start from the homepage.</p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <PrimaryButton href="/">Go to the homepage</PrimaryButton>
        <SecondaryButton href="/search/">Search the site</SecondaryButton>
      </div>
    </Container>
  );
}
