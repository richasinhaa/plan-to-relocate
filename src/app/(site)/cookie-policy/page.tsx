import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("cookie-policy");

export default function Page() {
  return <StaticPageView slug="cookie-policy" />;
}
