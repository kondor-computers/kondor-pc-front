import { initLocale, type LocaleParams } from "@/i18n/page";
import { routing } from "@/i18n/routing";
import { ruEnabled } from "@/lib/isolation";
import SiteShell, { siteMetadata } from "../SiteShell";

export async function generateMetadata({ params }: { params: LocaleParams }) {
  const locale = await initLocale(params);
  if (locale === "uk") return siteMetadata;
  return {
    ...siteMetadata,
    title: { default: "Игровые ПК · Kondor PC", template: "%s · Kondor PC" },
    description: "Игровые ПК с тестами FPS, гарантией и доставкой по Украине. Подбор под твои игры и бюджет.",
    openGraph: { ...siteMetadata.openGraph, locale: "ru_UA" },
  };
}

export function generateStaticParams() {
  return routing.locales.filter(locale => ruEnabled || locale === "uk").map(locale => ({ locale }));
}

export default async function RootLayout({
  children, params,
}: { children: React.ReactNode; params: LocaleParams }) {
  const locale = await initLocale(params);
  return <SiteShell locale={locale}>{children}</SiteShell>;
}
