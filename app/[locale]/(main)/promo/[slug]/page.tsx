import { isActive } from "@/lib/seo/routes";
import { useTranslations } from "next-intl";
import { initLocale } from "@/i18n/page";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {
  buildSanityPageContext,
  getAllLandingPageSlugs,
  getLandingPageBySlug,
} from "@/lib/data/adapter";
import {SchemaJsonFromSeo} from "@/components/seo/SchemaJsonFromUrl";
import {SeoContentBlock} from "@/components/seo/SeoContentBlock";
import {LandingPageBody} from "@/components/landings/LandingPageBody";
import {buildLandingMetadata} from "@/lib/sanity/landingSeo";
import {JsonLd, webPageJsonLd, faqPageJsonLd} from "@/lib/seo";
import {extractLandingFaqSchemaItems} from "@/lib/seo/faqSchema";

// ISR. Promo pages can have `expiresAt` set in Sanity; expired ones drop
// out of `generateStaticParams` automatically (handled in fetchLandingSlugs).
export const revalidate = 86400; // 24h fallback; see lib/sanity/revalidate.ts
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getAllLandingPageSlugs("promo");
  return slugs.map((slug) => ({slug}));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  await initLocale(params);
  const {slug} = await params;
  const page = await getLandingPageBySlug(slug, "promo");
  if (!page) notFound();
  return buildLandingMetadata({
    seo: page.seo,
    exclude: !isActive(page.expiresAt),
    path: `/promo/${slug}`,
    defaultTitle: page.internalTitle ?? slug,
  });
}

function PromoExpiredBanner() {
  const ui = useTranslations("ui");
  return (
    <div
      role="status"
      className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-3 text-center text-sm text-amber-200"
    >
      {ui("expired")}
    </div>
  );
}

export default async function PromoLandingPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  await initLocale(params);
  const {slug} = await params;
  const page = await getLandingPageBySlug(slug, "promo");
  if (!page) notFound();

  const isExpired = !isActive(page.expiresAt);

  const pageContext = buildSanityPageContext("promo", slug);
  const faqSchema = faqPageJsonLd(extractLandingFaqSchemaItems(page.sections));

  return (
    <>
      <SchemaJsonFromSeo seo={page.seo} excludeTypes={["FAQPage", "WebPage"]} />
      <JsonLd data={webPageJsonLd({path: "/promo/" + slug, name: page.seo?.metaTitle || page.internalTitle || slug})} />
      {faqSchema ? <JsonLd data={faqSchema} /> : null}
      {isExpired ? <PromoExpiredBanner /> : null}
      <LandingPageBody page={page} pageContext={pageContext} />
      <SeoContentBlock seo={page.seo} scopeKey={`promo-${slug}`} />
    </>
  );
}
