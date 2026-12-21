import { listingSeo } from "@/lib/seo/offerText";
import { isActive } from "@/lib/seo/routes";

import { initLocale } from "@/i18n/page";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {
  buildSanityPageContext,
  getAllLandingPageSlugs,
  getLandingPageBySlug,
  resolvePageContext,
} from "@/lib/data/adapter";
import {SchemaJsonFromSeo} from "@/components/seo/SchemaJsonFromUrl";
import {SeoContentBlock} from "@/components/seo/SeoContentBlock";
import {LandingPageBody} from "@/components/landings/LandingPageBody";
import {buildLandingMetadata} from "@/lib/sanity/landingSeo";
import {JsonLd, webPageJsonLd, faqPageJsonLd} from "@/lib/seo";
import {extractLandingFaqSchemaItems} from "@/lib/seo/faqSchema";

// ISR + on-demand revalidation via Sanity webhook → /api/revalidate.
export const revalidate = 86400; // 24h fallback; see lib/sanity/revalidate.ts
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getAllLandingPageSlugs("game-pc");
  return slugs.map((slug) => ({slug}));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  await initLocale(params);
  const {slug} = await params;
  const page = await getLandingPageBySlug(slug, "game-pc");
  if (!page) notFound();
  return buildLandingMetadata({
    seo: listingSeo(page.seo),
    exclude: !isActive(page.expiresAt),
    path: `/game-pc/${slug}`,
    defaultTitle: page.internalTitle ?? slug,
  });
}

export default async function GamePcLandingPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  await initLocale(params);
  const {slug} = await params;
  const page = await getLandingPageBySlug(slug, "game-pc");
  if (!page) notFound();

  const pageContext = page.context
    ? await resolvePageContext(page.context)
    : buildSanityPageContext("game-pc", slug);

  const faqSchema = faqPageJsonLd(extractLandingFaqSchemaItems(page.sections));

  return (
    <>
      <SchemaJsonFromSeo seo={page.seo} excludeTypes={["FAQPage", "WebPage"]} />
      <JsonLd data={webPageJsonLd({path: "/game-pc/" + slug, name: listingSeo(page.seo)?.metaTitle || page.internalTitle || slug})} />
      {faqSchema ? <JsonLd data={faqSchema} /> : null}
      <LandingPageBody page={page} pageContext={pageContext} />
      <SeoContentBlock seo={page.seo} scopeKey={`game-pc-${slug}`} />
    </>
  );
}
