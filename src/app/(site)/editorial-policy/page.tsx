import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("editorial-policy");

export default function Page() {
  return <StaticPageView slug="editorial-policy" />;
}
