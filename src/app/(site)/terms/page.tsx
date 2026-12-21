import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("terms");

export default function Page() {
  return <StaticPageView slug="terms" />;
}
