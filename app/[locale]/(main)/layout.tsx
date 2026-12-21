import { initLocale, type LocaleParams } from "@/i18n/page";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { RouteBreadcrumbs } from "@/components/shared/RouteBreadcrumbs";
import { NAV } from "@/components/layout/nav";
import { FooterWithNav, HeaderWithNav } from "./MainLayoutNav";
import { OrganizationJsonLd } from "@/components/seo/OrganizationJsonLd";

export default async function MainLayout({
  params: localeParams,
  children,
}: {
  params: LocaleParams;
  children: React.ReactNode;
}) {
  await initLocale(localeParams);
  return (
    <>
      <Suspense fallback={null}>
        <OrganizationJsonLd />
      </Suspense>
      <Suspense fallback={<Header navItems={NAV} />}>
        <HeaderWithNav />
      </Suspense>
      <main className="overflow-hidden">
        <RouteBreadcrumbs />
        {children}
      </main>
      <Suspense fallback={<Footer navItems={NAV} />}>
        <FooterWithNav />
      </Suspense>
    </>
  );
}
