import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("fact-checking-policy");

export default function Page() {
  return <StaticPageView slug="fact-checking-policy" />;
}
