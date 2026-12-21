import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("privacy-policy");

export default function Page() {
  return <StaticPageView slug="privacy-policy" />;
}
