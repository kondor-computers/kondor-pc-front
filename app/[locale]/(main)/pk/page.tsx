import { Suspense } from "react";
import type { CatalogParams } from "@/lib/catalog/queryParams";
import { technicalQuery } from "@/lib/seo/routes";
import { getTranslations } from "next-intl/server";
import { initLocale, type LocaleParams } from "@/i18n/page";
import type { Metadata } from "next";
import { getAllBuilds } from "@/lib/sanity-pc/builds";
import { getAllGames, makeGameShortLabelMap } from "@/lib/sanity-pc/games";
import { CatalogFilters } from "./CatalogFilters";
import { BuildCardStatic } from "@/components/shared/BuildCardStatic";
import { TechButtonLink } from "@/components/shared/TechButtonPrimitives";
import ArrowIcon from "@/components/icons/ArrowIcon";
import Image from "next/image";
import { SitePageSchemaJson } from "@/components/seo/SitePageSchemaJson";
import { SitePageSeoContent } from "@/components/seo/SitePageSeoContent";
import { metadataForSitePage, fetchSiteSeoByPageId } from "@/lib/sanity/siteSeoFetcher";
import { siteDefaults } from "@/lib/sanity/siteSeoConfig";
import { JsonLd, pcCatalogCollectionPageJsonLd } from "@/lib/seo";
import {
  filterBuilds,
  highlightGamesForFilters,
  parseFiltersFromParams,
} from "@/lib/catalog/pkFilters";

export const revalidate = 86400; // 24h fallback; see lib/sanity/revalidate.ts

export async function generateMetadata({
  params: localeParams,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<CatalogParams>;
}): Promise<Metadata> {
  await initLocale(localeParams);
  return metadataForSitePage("seoPcCatalogPage", technicalQuery(await searchParams));
}

export default async function CatalogPage({
  params: localeParams,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<CatalogParams>;
}) {
  const locale = await initLocale(localeParams);
  const ui = await getTranslations("ui");
  const params = await searchParams;
  const [builds, games] = await Promise.all([getAllBuilds(), getAllGames()]);
  const validGameSlugs = new Set(games.map((g) => g.slug));
  const filters = parseFiltersFromParams(params, validGameSlugs);
  const filtered = filterBuilds(builds, filters);
  const gameLabels = Object.fromEntries(
    games.map((g) => [g.slug, g.ukrName || g.name]),
  );
  const gameShortLabels = makeGameShortLabelMap(games);
  const highlightGames = highlightGamesForFilters(filters);
  const fpsResolution =
    filters.resolution !== "all" ? filters.resolution : undefined;
  const isFiltered = technicalQuery(params);
  const catalogSeo = isFiltered
    ? null
    : await fetchSiteSeoByPageId("seoPcCatalogPage").catch(() => null);
  const catalogSeoConfig = siteDefaults("seoPcCatalogPage", locale === "ru");

  return (
    <>
      <SitePageSchemaJson
        pageId="seoPcCatalogPage"
        excludeTypes={["CollectionPage", "ItemList"]}
      />
      {!isFiltered ? (
        <JsonLd
          data={pcCatalogCollectionPageJsonLd(filtered, {
            name:
              catalogSeo?.metaTitle?.trim() ||
              `${catalogSeoConfig.defaultTitle} — Kondor PC`,
            description:
              catalogSeo?.metaDescription?.trim() ||
              catalogSeoConfig.defaultDescription,
          })}
        />
      ) : null}
      <section className="relative container-site pt-8 lg:pt-12 pb-12 lg:pb-16">
        <div className="absolute -z-10 top-[-223px] lg:top-[-154px] left-[-860px] lg:left-[-160px] w-[1929px] h-[2007px]">
          <Image
            src="/images/pk/shadows.svg"
            alt=""
            width={1929}
            height={2007}
className="object-cover"
          />
        </div>
        <div className="mb-8 flex flex-wrap lg:flex-nowrap items-end justify-between gap-4">
          <div className="mb-5 md:mb-0">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.25em] text-muted-foreground">
              {ui("catalog")}
            </div>
            <h1 className="py-2 font-display text-[24px] font-bold md:text-5xl">
              {ui("pcTitle")}
            </h1>
            <p className="mt-2 text-[14px] leading-[120%] text-muted-foreground">
              {builds.length} {ui("buildCount")}
            </p>
          </div>
          <TechButtonLink
            href="/pidbir"
            variant="white"
            size="sm"
            className="w-full lg:max-w-[411px] min-h-7.5 py-1 px-2 text-center font-heading text-[10px] lg:text-[13px] font-medium leading-none tracking-normal"
          >
            <span className="flex items-center justify-center gap-1">
              <span className="text-balance">{ui("helpChoose")}</span>
              <ArrowIcon className="size-4 shrink-0" />
            </span>
          </TechButtonLink>
        </div>

        <div className="grid gap-8 md:grid-cols-[260px_1fr]">
          <CatalogFilters games={games} filters={filters} />

          <div>
            <div className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
              <div>
                {ui("found")}{" "}
                <span className="font-semibold text-foreground">
                  {filtered.length}
                </span>
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="rounded-lg border border-border bg-surface p-10 text-center">
                <div className="font-display text-xl font-bold">
                  {ui("noMatches")}
                </div>
                <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
                  {ui("tryFilters")}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <TechButtonLink
                    href="/pk"
                    variant="white"
                    className="font-heading tracking-normal h-9"
                  >
                    {ui("resetFilters")}
                  </TechButtonLink>
                  <TechButtonLink
                    href="/pidbir"
                    className="font-heading tracking-normal h-9"
                  >
                    {ui("tryPicker")}
                  </TechButtonLink>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
                {/* Карточки гидратируются отдельно от интерактивных фильтров. */}
                {filtered.map((b, i) => (
                  <Suspense key={b.slug} fallback={null}>
                    <BuildCardStatic
                      build={b}
                      pcGrid
                      variant="full"
                      gameLabels={gameLabels}
                      gameShortLabels={gameShortLabels}
                      highlightGames={highlightGames}
                      fpsResolution={fpsResolution}
                      priority={i < 2}
                    />
                  </Suspense>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      <SitePageSeoContent pageId="seoPcCatalogPage" />
    </>
  );
}
