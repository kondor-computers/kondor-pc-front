import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { buildNav } from "@/components/layout/nav";
import { fetchLandingNavItems } from "@/lib/sanity/landingAdapter";
import {
  getSiteContacts,
  headerContactLinks,
} from "@/lib/sanity/siteContacts";

const loadNav = cache(async () => {
  const promoLinks = await fetchLandingNavItems("promo").catch(() => []);
  return buildNav(await getTranslations("ui"), [], promoLinks);
});

export async function HeaderWithNav() {
  const [nav, contacts] = await Promise.all([
    loadNav(),
    getSiteContacts().catch(() => null),
  ]);
  return <Header navItems={nav} contacts={headerContactLinks(contacts)} />;
}

export async function FooterWithNav() {
  const nav = await loadNav();
  return <Footer navItems={nav} />;
}
