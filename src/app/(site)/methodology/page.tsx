import { StaticPageView, staticMetadata } from "../_components/static-page";

export const metadata = staticMetadata("methodology");

export default function Page() {
  return <StaticPageView slug="methodology" />;
}
