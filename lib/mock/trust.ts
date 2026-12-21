import type { UiTranslator } from "@/i18n/ui";
import type { TrustSignal } from "@/types/build";

export const trustSignals = (ui: UiTranslator): TrustSignal[] => [
  { key: "total_builds", value: "5000+", label: ui("pcsBuilt") },
  { key: "years_active", value: "6", label: ui("yearsMarket") },
  {
    key: "instagram_followers",
    value: ui("thousands"),
    label: ui("instagram"),
  },
  { key: "reviews_count", value: "500+", label: ui("instagramReviews") },
  { key: "warranty_max_years", value: ui("upToThree"), label: ui("warrantyYears") },
];
