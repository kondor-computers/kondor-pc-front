import { listingSeo } from "@/lib/seo/offerText";
import { seoLocale } from "@/lib/seo/locale";
import { cache } from "react";
import type { Metadata } from "next";
import type { PageSeo } from "@/types/blogPost";
import { buildPageMetadata } from "@/lib/sanity/pageSeo";
import { webPageJsonLd } from "@/lib/seo";
import {
  LEGAL_SEO_BY_SLUG,
  siteDefaults,
  type SiteSeoPageId,
} from "@/lib/sanity/siteSeoConfig";
import { contentClient } from "@/lib/sanity/read";
import { SANITY_REVALIDATE_SECONDS } from "@/lib/sanity/revalidate";
import { SITE_SEO_BY_DOCUMENT_ID } from "@/lib/sanity/siteSeoQueries";

export const fetchSiteSeoByPageId = cache(
  async (pageId: SiteSeoPageId): Promise<PageSeo | null> => {
    const row = await contentClient.fetch<{ seo?: PageSeo | null } | null>(
      SITE_SEO_BY_DOCUMENT_ID,
      { documentId: pageId },
      {
        next: {
          revalidate: SANITY_REVALIDATE_SECONDS,
          tags: ["site-seo", `site-seo:${pageId}`],
        },
      },
    );
    if (["seoHomePage", "seoPickerPage", "seoPcCatalogPage", "seoAccessoriesPage"].includes(pageId)) {
      return listingSeo(row?.seo);
    }
    return row?.seo ?? null;
  },
);

/** Build Next.js Metadata for a configured site page (Sanity → defaults). */
export async function metadataForSitePage(
  pageId: SiteSeoPageId,
  exclude = pageId === "seoPickerResultPage",
): Promise<Metadata> {
  const config = siteDefaults(pageId, seoLocale().ru);
  const seo = await fetchSiteSeoByPageId(pageId).catch(() => null);
  return buildPageMetadata({
    seo,
    exclude,
    path: config.path,
    defaultTitle: config.defaultTitle,
    defaultDescription: config.defaultDescription,
  });
}

/** WebPage JSON-LD for a configured site page (Sanity meta title → defaults). */
export async function webPageSchemaForSitePage(pageId: SiteSeoPageId) {
  const config = siteDefaults(pageId, seoLocale().ru);
  const seo = await fetchSiteSeoByPageId(pageId).catch(() => null);
  const name = seo?.metaTitle?.trim() || config.defaultTitle;
  return webPageJsonLd({ path: config.path, name });
}

/** SEO for `/legal/[slug]` when slug maps to a site SEO singleton. */
export async function metadataForLegalSlug(
  slug: string,
): Promise<Metadata | null> {
  const pageId = LEGAL_SEO_BY_SLUG[slug];
  if (!pageId) return null;
  return metadataForSitePage(pageId);
}
