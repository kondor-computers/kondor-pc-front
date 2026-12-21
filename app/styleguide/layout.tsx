import { setRequestLocale } from "next-intl/server";
import SiteShell, { siteMetadata } from "../SiteShell";

export const metadata = siteMetadata;

export default function StyleguideLayout({ children }: { children: React.ReactNode }) {
  setRequestLocale("uk");
  return <SiteShell locale="uk">{children}</SiteShell>;
}
