import type { UiKey } from "@/i18n/ui";
/**
 * TZ §6.2.3 Block 2: FPS bucketing for the UX color markers.
 * Newbies don't know if 60 FPS is good; thresholds + labels make it readable.
 */
export type FpsTier = "green" | "yellow" | "orange" | "red";

export function fpsTier(fps: number): FpsTier {
  if (fps >= 144) return "green";
  if (fps >= 60) return "yellow";
  if (fps >= 30) return "orange";
  return "red";
}

export const FPS_TIER_META: Record<
  FpsTier,
  { label: UiKey; note: UiKey; colorVar: string }
> = {
  green: {
    label: "comfort",
    note: "esports",
    colorVar: "var(--fps-green)",
  },
  yellow: {
    label: "stable",
    note: "smooth",
    colorVar: "var(--fps-yellow)",
  },
  orange: {
    label: "limited",
    note: "lower",
    colorVar: "var(--fps-orange)",
  },
  red: {
    label: "avoid",
    note: "tooLow",
    colorVar: "var(--fps-red)",
  },
};
