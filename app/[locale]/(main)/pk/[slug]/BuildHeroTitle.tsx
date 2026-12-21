import { useTranslations } from "next-intl";
import type { Build } from "@/types/build";

/** Server-rendered product title — paints before configurator client JS. */
export function BuildHeroTitle({ build }: { build: Build }) {
  const ui = useTranslations("ui");
  return (
    <div className="min-w-0 @container">
      <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.25em] text-muted-foreground">
        {ui("gamingPcLabel")} {build.tier}
      </div>
      <h1 className="break-words font-display text-[min(11cqw,40px)] lg:text-[min(11cqw,60px)] font-bold uppercase leading-none tracking-tight">
        {build.name}
      </h1>
      <p className="mt-3 lg:mt-2 text-[16px] lg:text-[18px] text-muted-foreground">
        {build.shortTagline}
      </p>
    </div>
  );
}
