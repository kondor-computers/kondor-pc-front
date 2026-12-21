import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { SpecPill } from "@/components/shared/SpecPill";
import { PriceBlock } from "@/components/shared/PriceBlock";
import { TechButtonDisplay } from "@/components/shared/TechButtonPrimitives";
import { ChassisArt } from "@/components/brand/ChassisArt";
import { CardImageCarousel } from "@/components/shared/CardImageCarousel";
import type { Build, Resolution } from "@/types/build";
import {
  defaultBuildImageAlt,
  resolveBuildGalleryImages,
} from "@/lib/build/images";
import { fpsTier, FPS_TIER_META } from "@/lib/fps-thresholds";

type Variant = "compact" | "full";

const RESOLUTION_LABEL = {
  fullhd: "Full HD",
  "2k": "2K",
  "4k": "4K",
} as const;

function ukrainianDaysWord(count: number): string {
  const n = Math.abs(Math.trunc(count)) % 100;
  const last = n % 10;
  if (n >= 11 && n <= 14) return "днів";
  if (last === 1) return "день";
  if (last >= 2 && last <= 4) return "дні";
  return "днів";
}

/** Server-rendered catalog card — no gallery carousel JS. */
export function BuildCardStatic({
  build,
  variant = "full",
  highlightGames,
  gameLabels,
  gameShortLabels,
  fpsResolution,
  badge,
  priority = false,
  pcGrid = false,
  className,
}: {
  build: Build;
  variant?: Variant;
  highlightGames?: string[];
  gameLabels?: Record<string, string>;
  gameShortLabels?: Record<string, string>;
  /** Роздільна здатність для відображення FPS у картці (напр. з фільтра каталогу). За замовчуванням — build.targetResolution. */
  fpsResolution?: Resolution;
  badge?: string;
  priority?: boolean;
  pcGrid?: boolean;
  className?: string;
}) {
  const statusLabel =
    build.status === "in_stock"
      ? "В наявності"
      : build.status === "assemble_on_order"
        ? `Збираємо за ${build.assemblyDays} ${ukrainianDaysWord(build.assemblyDays)}`
        : build.status === "out_of_stock"
          ? "Немає в наявності"
          : "Архів";

  const galleryImages = resolveBuildGalleryImages(build);
  const defaultAlt = defaultBuildImageAlt();
  const displayResolution = fpsResolution ?? build.targetResolution;

  return (
    <Link
      href={`/pk/${build.slug}`}
      className={cn(
        "build-hero-card relative block overflow-hidden",
        "motion-reduce:transform-none",
        className,
      )}
    >
      <div className="pointer-events-none absolute top-[-100px] right-[-100px] size-[256px] rounded-full bg-brand-primary/25 blur-[64px]" />

      <div className="relative flex h-full flex-col gap-4 p-5">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <div className="font-heading text-2xl font-bold uppercase tracking-wider">
              {build.name}
            </div>
          </div>
          {badge ? (
            <div className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[rgba(19,158,217,0.9)]">
              {badge}
            </div>
          ) : (
            <div className="mt-1 size-3 shrink-0 rounded-full bg-brand-primary ring-2 ring-background" />
          )}
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md">
          <div className="absolute z-20 top-2 left-2 max-w-[calc(100%-1rem)] whitespace-normal font-heading text-[8px] text-black uppercase leading-tight bg-brand-primary rounded-full px-3 py-2">
            {build.shortTagline}
          </div>
          <ChassisArt className="absolute inset-0 size-full" />
          <CardImageCarousel
            images={galleryImages}
            defaultAlt={defaultAlt}
            pcGrid={pcGrid}
            // /pk has a 260px sidebar + 32px gap at md. Allow 20% for
            // 16:10 sources covering a 4:3 frame, including card padding.
            sizes={pcGrid
              ? "(min-width: 1280px) 310px, (min-width: 768px) calc(60vw - 260px), (min-width: 640px) 50vw, 92vw"
              : "(min-width: 1280px) 400px, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 92vw"}
            quality={85}
            priority={priority}
          />
        </div>

        <SpecPill
          specs={[
            { key: "cpu", value: build.spec.cpu },
            { key: "gpu", value: build.spec.gpu, note: build.spec.gpuVram },
            { key: "ram", value: build.spec.ram, note: build.spec.ramSpeed },
            { key: "storage", value: build.spec.storage },
          ]}
        />

        {variant === "full" && highlightGames && highlightGames.length > 0 && (
          <div className="tabular space-y-1.5 rounded-md border border-border bg-background/40 py-3 px-1.5">
            <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              У твоїх іграх · {RESOLUTION_LABEL[displayResolution]}
            </div>
            {highlightGames.slice(0, 3).map((slug) => {
              const entry = build.fps.find(
                (f) => f.gameSlug === slug && f.resolution === displayResolution,
              );
              if (!entry) return null;
              const tier = fpsTier(entry.fpsAvg);
              const isGreen = tier === "green";
              return (
                <div
                  key={slug}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-muted-foreground">
                    {gameShortLabels?.[slug] ?? gameLabels?.[slug] ?? slug}
                  </span>
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        isGreen && "animate-fps-pulse",
                      )}
                      style={{ background: FPS_TIER_META[tier].colorVar }}
                    />
                    <span className="font-semibold">{entry.fpsAvg} FPS</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-auto space-y-3 pt-1">
          <PriceBlock
            priceUah={build.priceUah}
            oldPriceUah={build.oldPriceUah}
            size="sm"
            showInstallment={false}
          />
          <TechButtonDisplay size="sm" variant="inverse" className="w-full h-9">
            Детальніше
          </TechButtonDisplay>
        </div>

        <div className="-mx-5 -mb-5 mt-0 border-t border-border bg-background/50 px-5 py-2 text-[11px] uppercase tracking-wider text-muted-foreground">
          {build.status === "in_stock" ? "✓ " : "• "}
          {statusLabel}
        </div>
      </div>
    </Link>
  );
}
