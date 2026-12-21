import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("about");

export default function Page() {
  return <StaticPageView slug="about" />;
}
