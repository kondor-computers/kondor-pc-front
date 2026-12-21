import { initLocale, type LocaleParams } from "@/i18n/page";
import { routing } from "@/i18n/routing";
import { isolated } from "@/lib/isolation";
import SiteShell, { siteMetadata } from "../SiteShell";

export const metadata = siteMetadata;

export function generateStaticParams() {
  return routing.locales.filter(locale => isolated || locale === "uk").map(locale => ({ locale }));
}

export default async function RootLayout({
  children, params,
}: { children: React.ReactNode; params: LocaleParams }) {
  const locale = await initLocale(params);
  return <SiteShell locale={locale}>{children}</SiteShell>;
}
