import { seoLocale } from "@/lib/seo/locale";
import type { Build } from "@/types/build";
import { SITE_URL } from "@/lib/seo/constants";
import { formatPrice } from "@/lib/format";

function normalizeSiteUrl(): string {
  return SITE_URL.replace(/\/$/, "");
}

function visibleCatalogBuilds(builds: Build[]): Build[] {
  return builds.filter((build) => build.status !== "archived");
}

function defaultCatalogDescription(builds: Build[]): string | undefined {
  if (builds.length === 0) return undefined;

  const minPrice = builds.reduce(
    (min, build) => Math.min(min, build.priceUah),
    builds[0].priceUah,
  );

  if (seoLocale().ru) return `${builds.length} игровых ПК от ${formatPrice(minPrice)}. Реальные тесты FPS в играх.`;
  return `${builds.length} готових ігрових ПК від ${formatPrice(minPrice)}. Реальний FPS у CS2, Warzone, Cyberpunk 2077. Збірка 3 дні, гарантія від 12 місяців.`;
}

export function pcCatalogCollectionPageJsonLd(
  builds: Build[],
  options?: { name?: string; description?: string },
) {
  const siteUrl = normalizeSiteUrl();
  const { language, url, ru } = seoLocale();
  const catalogUrl = url("/pk");
  const catalogBuilds = visibleCatalogBuilds(builds);
  const name = options?.name?.trim() || (ru ? "Каталог игровых ПК — Kondor PC" : "Каталог ігрових ПК — Kondor PC");
  const description =
    options?.description?.trim() || defaultCatalogDescription(catalogBuilds);

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    url: catalogUrl,
    ...(description ? { description } : {}),
    inLanguage: language,
    publisher: { "@id": `${siteUrl}/#organization` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: catalogBuilds.map((build, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: build.name,
        url: url("/pk/" + build.slug),
      })),
    },
  };
}
