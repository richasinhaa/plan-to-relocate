import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("contact");

export default function Page() {
  return <StaticPageView slug="contact" />;
}
