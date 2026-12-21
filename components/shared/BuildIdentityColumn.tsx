"use client";

import { useTranslations } from "next-intl";
import { PriceBlock } from "@/components/shared/PriceBlock";
import { PurchaseActions } from "@/components/shared/PurchaseActions";
import {
  Configurator,
  useProductConfigurator,
} from "@/components/shared/ProductConfigurator";
import { ContactManager } from "@/components/shared/ContactManager";
import { UpgradeSuggestion } from "@/components/shared/UpgradeSuggestion";
import type { BuildStatus } from "@/types/build";

export function BuildIdentityColumn() {
  const ui = useTranslations("ui");
  const STATUS = {
    in_stock: {
      label: ui("shipTomorrow"),
      dot: "var(--fps-green)",
    },
    assemble_on_order: {
      label: ui("customOrder"),
      dot: "var(--fps-yellow)",
    },
    out_of_stock: { label: ui("soldOut"), dot: "var(--fps-red)" },
    archived: { label: ui("archive"), dot: "var(--muted-foreground)" },
  } as const;
  const { build, resolvedPriceUah, resolvedOldPriceUah, resolvedSpec } =
    useProductConfigurator();
  const status = STATUS[build.status as BuildStatus];

  return (
    <div className="min-w-0 flex flex-col gap-5">
      <div className="tabular grid grid-cols-2 gap-3 rounded-md border border-border bg-surface p-4 text-sm">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {ui("cpu")}
          </div>
          <div className="break-words font-semibold">{resolvedSpec.cpu}</div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {ui("gpu")}
          </div>
          <div className="break-words font-semibold">
            {resolvedSpec.gpu}
            {resolvedSpec.gpuVram && (
              <span className="text-muted-foreground">
                {" "}
                · {resolvedSpec.gpuVram}
              </span>
            )}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {ui("ram")}
          </div>
          <div className="break-words font-semibold">{resolvedSpec.ram}</div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {ui("storage")}
          </div>
          <div className="break-words font-semibold">
            {resolvedSpec.storage}
          </div>
        </div>
      </div>

      <Configurator />

      <PriceBlock
        priceUah={resolvedPriceUah}
        oldPriceUah={resolvedOldPriceUah}
        size="lg"
      />

      <div className="flex items-center gap-2 rounded-md border border-border bg-surface/60 px-3 py-2 text-sm">
        <span
          className="size-2 rounded-full"
          style={{ background: status.dot }}
        />
        <span>{status.label}</span>
        {build.status === "assemble_on_order" && (
          <span className="ml-auto text-xs text-muted-foreground">
            · {ui("assemblyDays", { days: build.assemblyDays })}
          </span>
        )}
      </div>

      <PurchaseActions
        slug={build.slug}
        name={build.name}
        priceUah={build.priceUah}
      />

      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
        {ui("warrantyShort")}
      </div>
    </div>
  );
}
