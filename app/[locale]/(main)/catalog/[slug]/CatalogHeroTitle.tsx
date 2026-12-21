import { catalogLabel } from "@/i18n/catalogLabels";
import { useLocale } from "next-intl";
import type { CatalogProductDetail } from "@/types/catalog";

/** Server-rendered title block — paints before purchase panel client JS. */
export function CatalogHeroTitle({ item }: { item: CatalogProductDetail }) {
  const locale = useLocale();
  return (
    <div className="flex flex-col gap-5">
      {item.category && (
        <div className="text-[11px] font-medium uppercase tracking-[0.25em] text-muted-foreground">
          {catalogLabel(locale, item.category.name)}
        </div>
      )}
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide md:text-5xl">
        {catalogLabel(locale, item.name)}
      </h1>
      {item.description && (
        <p className="mb-4 text-sm leading-[120%] text-muted-foreground">
          {item.description}
        </p>
      )}
    </div>
  );
}
