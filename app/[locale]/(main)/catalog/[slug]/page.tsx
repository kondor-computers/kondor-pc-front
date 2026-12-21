import { getTranslations } from "next-intl/server";
import { initLocale } from "@/i18n/page";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd, breadcrumbJsonLd, catalogProductJsonLd } from "@/lib/seo";
import { ProductOgType } from "@/components/seo/ProductOgType";

import { getItemBySlug, getCatalogItems } from "@/lib/sanity/fetchers";
import { urlFor } from "@/lib/sanity/image";
import { catalogLcpSrc } from "@/lib/catalog/photoUrls";
import { SimilarCatalogSection } from "./SimilarCatalogSection";
import { SimilarCatalogSkeleton } from "./SimilarCatalogSkeleton";
import { buildPageMetadata } from "@/lib/sanity/pageSeo";
import { CatalogDetailProvider } from "./CatalogDetailProvider";
import { ViewItemTracker } from "@/components/analytics/ViewItemTracker";
import { CatalogHeroLcpImage } from "./CatalogHeroLcpImage";
import { CatalogHeroTitle } from "./CatalogHeroTitle";
import { CatalogHeroPrice } from "./CatalogHeroPrice";
import { LazyCatalogGalleryOverlay } from "./LazyCatalogGalleryOverlay";
import { LazyCatalogPurchasePanel } from "./LazyCatalogPurchasePanel";
import { CatalogDetailSections } from "./CatalogDetailSections";

export const revalidate = 86400; // 24h fallback; see lib/sanity/revalidate.ts

export async function generateStaticParams() {
  const items = await getCatalogItems();
  return items.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const locale = await initLocale(params);
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  if (!item) notFound();

  const ogImage = item.seoImage?.asset
    ? urlFor(item.seoImage).width(1200).height(630).fit("crop").url()
    : item.coloropts?.[0]?.photos?.[0]?.asset
      ? urlFor(item.coloropts[0].photos[0])
          .width(1200)
          .height(630)
          .fit("crop")
          .url()
      : undefined;

  return buildPageMetadata({
    path: `/catalog/${item.slug}`,
    seo: null,
    defaultTitle: item.seoTitle || item.name,
    defaultDescription: item.seoDescription || item.description ||
      `${item.name} — ${locale === "ru" ? "купить в" : "купити в"} Kondor PC`,
    imageUrl: ogImage,
    openGraphType: "product",
  });
}

export default async function CatalogDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  await initLocale(params);
  const ui = await getTranslations("ui");
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  if (!item) notFound();

  const productImageUrl = item.seoImage?.asset
    ? urlFor(item.seoImage).width(1200).height(630).fit("crop").url()
    : item.coloropts?.[0]?.photos?.[0]?.asset
      ? urlFor(item.coloropts[0].photos[0])
          .width(1200)
          .height(630)
          .fit("crop")
          .url()
      : undefined;

  const lcpSrc = catalogLcpSrc(item.coloropts?.[0]?.photos?.[0]);

  return (
    <>
      <ProductOgType />
      <JsonLd
        data={[
          catalogProductJsonLd(item, { imageUrl: productImageUrl }),
          breadcrumbJsonLd([
            { name: ui("home"), url: "/" },
            { name: ui("accessoriesCatalog"), url: "/catalog" },
            { name: item.name, url: `/catalog/${item.slug}` },
          ]),
        ]}
      />

      <CatalogDetailProvider item={item}>
        <ViewItemTracker
          item={{
            slug: item.slug,
            name: item.name,
            colorCode: item.coloropts?.[0]?.code,
            priceUah:
              typeof item.priceDiscount === "number" &&
              item.priceDiscount < item.price
                ? item.priceDiscount
                : item.price,
          }}
        />
        <section className="container-site pb-10">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <div className="relative">
                {lcpSrc ? (
                  <CatalogHeroLcpImage src={lcpSrc} alt={item.name} />
                ) : (
                  <div className="card-frame-md flex aspect-square items-center justify-center overflow-hidden bg-surface/40 text-sm text-muted-foreground">
                    {ui("noPhoto")}
                  </div>
                )}
                {lcpSrc ? <LazyCatalogGalleryOverlay /> : null}
              </div>
            </div>

            <div>
              <CatalogHeroTitle item={item} />
              <CatalogHeroPrice item={item} />
              <LazyCatalogPurchasePanel />
            </div>
          </div>
        </section>
      </CatalogDetailProvider>

      <CatalogDetailSections item={item} />

      {item.category?.slug && (
        <Suspense fallback={<SimilarCatalogSkeleton />}>
          <SimilarCatalogSection
            slug={item.slug}
            categorySlug={item.category.slug}
          />
        </Suspense>
      )}
    </>
  );
}
