import type messages from "@/messages/uk.json";

export type UiKey = keyof typeof messages.ui;
export type UiTranslator = (key: UiKey, values?: Record<string, string | number>) => string;

declare module "next-intl" {
  interface AppConfig {
    Locale: import("./routing").Locale;
    Messages: typeof messages;
  }
}
