import { getTranslations } from "next-intl/server";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { FpsTable } from "@/components/shared/FpsTable";
import { getAllGames, makeGameShortLabelMap } from "@/lib/sanity-pc/games";
import type { Build } from "@/types/build";
import { cn } from "@/lib/utils";

function Section({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("", className)}>
      <div className="relative container-site">{children}</div>
    </section>
  );
}

export async function FpsTableSection({ build }: { build: Build }) {
  const ui = await getTranslations("ui");
  const gamesCatalog = await getAllGames();
  const gameShortLabels = makeGameShortLabelMap(gamesCatalog);

  return (
    <Section className="pt-3 pb-15 lg:pb-0 lg:pt-[128px]">
      <SectionHeader
        kicker={ui("whatYouGet")}
        title={ui("fpsTitle")}
        subtitle={ui("fpsText")}
        titleClassName="mt-3 lg:mt-7 mb-5 lg:mb-10 lg:text-[36px]"
        subtitleClassName="lg:max-w-[466px]"
      />
      <FpsTable build={build} gameShortLabels={gameShortLabels} />
    </Section>
  );
}
