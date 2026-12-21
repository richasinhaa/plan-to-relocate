import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("disclaimer");

export default function Page() {
  return <StaticPageView slug="disclaimer" />;
}
