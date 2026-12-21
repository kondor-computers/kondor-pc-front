import { getTranslations } from "next-intl/server";
import { initLocale, type LocaleParams } from "@/i18n/page";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { RouteBreadcrumbs } from "@/components/shared/RouteBreadcrumbs";
import { buildNav } from "@/components/layout/nav";
import { fetchLandingNavItems } from "@/lib/sanity/landingAdapter";
import {
  getSiteContacts,
  headerContactLinks,
} from "@/lib/sanity/siteContacts";

export default async function CheckoutLayout({
  params: localeParams,
  children,
}: {
  params: LocaleParams;
  children: React.ReactNode;
}) {
  await initLocale(localeParams);
  const [promoLinks, contacts] = await Promise.all([
    fetchLandingNavItems("promo").catch(() => []),
    getSiteContacts().catch(() => null),
  ]);
  const nav = buildNav(await getTranslations("ui"), [], promoLinks);

  return (
    <>
      <Header navItems={nav} contacts={headerContactLinks(contacts)} />
      <main className="overflow-hidden">
        <RouteBreadcrumbs />
        {children}
      </main>
      <Footer navItems={nav} />
    </>
  );
}
