import { merchantTerms } from "@/lib/seo/merchantTerms";
import { faqText } from "@/i18n/faqLinks";
import { seoLocale } from "@/lib/seo/locale";
import type { Build, Faq } from "@/types/build";
import type { CatalogProductDetail } from "@/types/catalog";
import type { FaqSchemaItem } from "@/lib/seo/faqSchema";
import { pcBuildProductJsonLd } from "@/lib/seo/pcBuildProductJsonLd";
import {
  DEFAULT_EMAIL,
  DEFAULT_INSTAGRAM_URL,
  DEFAULT_PHONE,
  DEFAULT_TELEGRAM_URL,
  ORGANIZATION_LOGO_HEIGHT,
  ORGANIZATION_LOGO_URL,
  ORGANIZATION_LOGO_WIDTH,
  SITE_URL,
} from "@/lib/seo/constants";
import {
  ensureHttps,
  getSiteContacts,
  telegramHref,
} from "@/lib/sanity/siteContacts";

export async function organizationJsonLd() {
  const contacts = await getSiteContacts().catch(() => null);

  const phone = contacts?.phone ?? DEFAULT_PHONE;
  const email = contacts?.email ?? DEFAULT_EMAIL;
  const telegramUrl = contacts?.telegramChatUrl
    ? ensureHttps(contacts.telegramChatUrl)
    : contacts?.telegram
      ? telegramHref(contacts.telegram)
      : DEFAULT_TELEGRAM_URL;
  const instagramUrl = contacts?.instagramUrl
    ? ensureHttps(contacts.instagramUrl)
    : DEFAULT_INSTAGRAM_URL;
  const youtubeUrl = contacts?.youtubeUrl
    ? ensureHttps(contacts.youtubeUrl)
    : "https://www.youtube.com/@kondorpc";

  const siteUrl = SITE_URL.replace(/\/$/, "");

  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "OnlineStore"],
    "@id": `${siteUrl}/#organization`,
    name: "Kondor PC",
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: ORGANIZATION_LOGO_URL,
      width: ORGANIZATION_LOGO_WIDTH,
      height: ORGANIZATION_LOGO_HEIGHT,
    },
    foundingDate: "2020",
    telephone: phone,
    email,
    areaServed: "UA",
    sameAs: [telegramUrl, instagramUrl, youtubeUrl],
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: phone,
        contactType: "customer service",
        areaServed: "UA",
        availableLanguage: "Ukrainian",
      },
      {
        "@type": "ContactPoint",
        email,
        contactType: "customer service",
        areaServed: "UA",
      },
      {
        "@type": "ContactPoint",
        url: telegramUrl,
        contactType: "customer service",
      },
    ],
  };
}

export function websiteJsonLd() {
  const siteUrl = SITE_URL.replace(/\/$/, "");

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": seoLocale().url("/") + "#website",
    name: "Kondor PC",
    url: seoLocale().url("/"),
    inLanguage: seoLocale().language,
    publisher: { "@id": `${siteUrl}/#organization` },
  };
}

export function webPageJsonLd({ path, name }: { path: string; name: string }) {
  const siteUrl = SITE_URL.replace(/\/$/, "");
  const url = seoLocale().url(path);

  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    name,
    url,
    inLanguage: seoLocale().language,
    publisher: { "@id": `${siteUrl}/#organization` },
  };
}

export function collectionJsonLd(path: string, name: string) {
  return { ...webPageJsonLd({ path, name }), "@type": "CollectionPage" };
}

export function breadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: seoLocale().url(item.url),
    })),
  };
}

export { howToAssemblyJsonLd } from "@/lib/seo/howToAssemblyJsonLd";
export { pcCatalogCollectionPageJsonLd } from "@/lib/seo/pcCatalogCollectionPageJsonLd";
export { pcBuildVideoObjectJsonLd } from "@/lib/seo/pcBuildVideoObjectJsonLd";
export { blogPostingJsonLd } from "@/lib/seo/blogPostingJsonLd";

export function productJsonLd(
  build: Build,
  imageUrl: string,
  options?: { gameLabels?: Record<string, string> },
) {
  return pcBuildProductJsonLd(build, imageUrl, options);
}

export function catalogProductJsonLd(
  item: CatalogProductDetail,
  options?: { imageUrl?: string },
) {
  const price = typeof item.priceDiscount === "number" && item.priceDiscount < item.price
    ? item.priceDiscount : item.price;
  const url = seoLocale().url("/catalog/" + item.slug);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url + "#product",
    url,
    name: item.name,
    description: item.description?.trim() || [
      item.generalname || item.category?.name,
      item.name,
      ...item.chars.filter(row => row.name && row.char).slice(0, 3)
        .map(row => row.name + ": " + row.char),
    ].filter(Boolean).join(". "),
    ...(options?.imageUrl ? { image: options.imageUrl } : {}),
    brand: { "@type": "Brand", name: "Kondor PC" },
    sku: item.id,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "UAH",
      price: String(price),
      ...merchantTerms(),
      availability: item.outOfStock
        ? "https://schema.org/OutOfStock"
        : item.preorder
          ? "https://schema.org/PreOrder"
          : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@id": SITE_URL + "/#organization",
      },
    },
  };
}

export type { FaqSchemaItem } from "@/lib/seo/faqSchema";

export function faqPageJsonLd(items: Faq[] | FaqSchemaItem[]): object | null {
  const { locale, language } = seoLocale();
  const mainEntity = items
    .filter((f) => f.question?.trim() && f.answer?.trim())
    .map((f) => ({
      "@type": "Question",
      name: f.question.trim(),
      acceptedAnswer: { "@type": "Answer", text: faqText(f.answer.trim(), locale) },
    }));

  if (mainEntity.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: language,
    mainEntity,
  };
}

export function JsonLd({ data }: { data: object | object[] }) {
  const payload = Array.isArray(data) ? data : [data];
  return (
    <>
      {payload.map((d, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }}
        />
      ))}
    </>
  );
}
