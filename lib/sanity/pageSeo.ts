import { notFound } from "next/navigation";
import { localCms } from "./read";
/**
 * Shared builder that converts a Sanity `seoSettings` payload into Next.js
 * Metadata. Used across the site (blog, landing pages, product cards, etc.),
 * not just the blog. Pattern mirrors nbyg-front's getMetadataFromSanity,
 * adapted to Kondor PC's SITE_URL and brand defaults.
 */
import type { Metadata } from "next";
import type { PageSeo } from "@/types/blogPost";
import { DEFAULT_SOCIAL_IMAGE_URL, SITE_URL } from "@/lib/seo/constants";
import { contentLanguage } from "./localTranslation";
import { alternatesFor, noIndex } from "@/lib/seo/routes";
import { hasLanguagePair } from "@/lib/seo/pairs";
import { isolated } from "@/lib/isolation";
import { resolveOpengraphImageUrl } from "@/lib/sanity/seoImage";


/**
 * `product` is part of the Open Graph spec but not Next.js's typed
 * `openGraph.type` union (Next throws on unknown types). For it we omit
 * `og:type` from the resolved metadata and let the page render its own
 * `<meta property="og:type" content="product" />` (hoisted by React 19).
 */
type OpenGraphTypeOption = "website" | "article" | "product";

interface MetadataFromSeoParams {
  seo: PageSeo | null | undefined;
  path: string;
  defaultTitle?: string;
  defaultDescription?: string;
  openGraphType?: OpenGraphTypeOption;
  publishedTime?: string;
  modifiedTime?: string;
  imageUrl?: string;
  exclude?: boolean;
}

export function buildPageMetadata({
  seo,
  path,
  defaultTitle,
  defaultDescription,
  imageUrl,
  exclude = false,
  openGraphType = "website",
  publishedTime,
  modifiedTime,
}: MetadataFromSeoParams): Metadata {
  const { locale } = contentLanguage();
  const ru = locale === "ru";
  const available = hasLanguagePair(path);
  if (ru && localCms() && !available && !path.startsWith("/oformlennya")) notFound();
  const pair = !exclude && available;
  const alternates = alternatesFor(path, locale, pair);
  const metaTitle = seo?.metaTitle?.trim() || defaultTitle?.trim() || (ru ? "Блог об игровых ПК · Kondor PC" : "Блог Kondor PC");
  const metaDescription = seo?.metaDescription?.trim() || defaultDescription?.trim() ||
    (ru ? "Тесты, обзоры и советы по выбору игровых ПК и комплектующих." : "Гайди, огляди та поради щодо ігрових ПК і комплектуючих.");
  const ogTitle = seo?.opengraphTitle?.trim() || metaTitle;
  const ogDescription = seo?.opengraphDescription?.trim() || metaDescription;

  let keywords: string[] | undefined;
  if (seo?.keywords) {
    if (Array.isArray(seo.keywords)) {
      keywords = seo.keywords.length > 0 ? seo.keywords : undefined;
    } else if (typeof seo.keywords === "string") {
      const parsed = seo.keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);
      keywords = parsed.length > 0 ? parsed : undefined;
    }
  }

  const ogImageUrl = imageUrl || resolveOpengraphImageUrl(seo) || DEFAULT_SOCIAL_IMAGE_URL;
  const ogImages = [{
    url: ogImageUrl,
    ...(ogImageUrl === DEFAULT_SOCIAL_IMAGE_URL ? {} : { width: 1200, height: 630 }),
    alt: seo?.opengraphImage?.alt || metaTitle,
  }];

  const baseOpenGraph = {
    title: ogTitle,
    description: ogDescription,
    locale: ru ? "ru_UA" : "uk_UA",
    alternateLocale: pair ? (ru ? "uk_UA" : "ru_UA") : undefined,
    siteName: "Kondor PC",
    url: alternates.canonical,
    images: ogImages,
  };

  // For `product` we leave `type` off so Next emits no `og:type`; the product
  // page renders <ProductOgType /> instead (og:type=product).
  const openGraph =
    openGraphType === "product"
      ? baseOpenGraph
      : {
          ...baseOpenGraph,
          type: openGraphType,
          ...(openGraphType === "article" && publishedTime
            ? { publishedTime }
            : {}),
          ...(openGraphType === "article" && modifiedTime
            ? { modifiedTime }
            : {}),
        };

  return {
    metadataBase: new URL(SITE_URL),
    // Absolute title — root layout `template` must not append "· Kondor PC" again.
    title: { absolute: metaTitle },
    description: metaDescription,
    keywords,
    alternates,
    ...(isolated || exclude || (ru && !pair) ? { robots: noIndex } : {}),
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [ogImageUrl],
    },
  };
}
