import { getTranslations } from "next-intl/server";
import { draftMetadata, initLocale, type LocaleParams } from "@/i18n/page";
import type { Metadata } from "next";
import { SelectionForm } from "./SelectionForm";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { getAllGames } from "@/lib/sanity-pc/games";
import { PickerDecor } from "./PickerDecor";
import { SitePageSchemaJson } from "@/components/seo/SitePageSchemaJson";
import { SiteWebPageJsonLd } from "@/components/seo/SiteWebPageJsonLd";
import { SitePageSeoContent } from "@/components/seo/SitePageSeoContent";
import { metadataForSitePage } from "@/lib/sanity/siteSeoFetcher";
import { fetchLandingPreviews } from "@/lib/sanity/landingAdapter";
import GamePcLandingsSection from "@/components/landings/GamePcLandingsSection";

export async function generateMetadata({ params: localeParams }: { params: LocaleParams }): Promise<Metadata> {
  if ((await initLocale(localeParams)) === "ru") return draftMetadata;
  return metadataForSitePage("seoPickerPage");
}

export const revalidate = 86400; // 24h fallback; see lib/sanity/revalidate.ts

export default async function PidbirPage({ params: localeParams }: { params: LocaleParams }) {
  await initLocale(localeParams);
  const ui = await getTranslations("ui");
  const [gamesCatalog, gamePcLandings] = await Promise.all([
    getAllGames(),
    fetchLandingPreviews("game-pc").catch(() => []),
  ]);
  return (
    <>
      <SitePageSchemaJson pageId="seoPickerPage" excludeTypes={["WebPage"]} />
      <SiteWebPageJsonLd pageId="seoPickerPage" />
      <div className="">
        <section className="relative py-[150px] lg:pb-30 mb-15 lg:mb-25 rounded-b-[40px] overflow-hidden">
          <div className="relative container-site">
            <div className="lg:hidden absolute -z-20 top-[-150px] left-[-360px] w-[873px] h-[755px] pointer-events-none">
              <PickerDecor file="decor-mob.webp" width={873} height={755} />
            </div>
            <div className="hidden lg:block -z-10 absolute bottom-[-1143px] left-[-837px] xl:left-[-787px] w-[3375px] h-[1887px] pointer-events-none">
              <PickerDecor file="shadows-desk.svg" width={3375} height={1887} />
            </div>
            <div className="hidden lg:block absolute -z-20 top-[-160px] left-[-277px] w-[890px] h-[916px] pointer-events-none">
              <PickerDecor file="decor-left-desk.webp" width={890} height={916} />
            </div>
            <div className="hidden lg:block absolute -z-20 top-[-160px] right-[-327px] w-[871px] h-[640px] pointer-events-none">
              <PickerDecor file="decor-right-desk.webp" width={871} height={640} />
            </div>
            <SectionHeader
              kicker={ui("picker")}
              title={ui("pickerTitle")}
              subtitle={ui("pickerText")}
              titleClassName="mt-3 mb-5 lg:mt-7 lg:mb-10"
              subtitleClassName="lg:max-w-[398px]"
              className="mb-0 lg:max-w-[606px] lg:mx-auto"
              titleAs="h1"
            />
          </div>
        </section>
        <div className="container-site">
          <SelectionForm gamesCatalog={gamesCatalog} />
        </div>
      </div>
      <GamePcLandingsSection landings={gamePcLandings} />
      <SitePageSeoContent pageId="seoPickerPage" />
    </>
  );
}
