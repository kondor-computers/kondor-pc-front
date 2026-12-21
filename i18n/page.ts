import { contentLanguage } from "@/lib/sanity/localTranslation";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { isolated } from "@/lib/isolation";
import { routing } from "./routing";

export type LocaleParams = Promise<{ locale: string }>;

// До проверки полноты переводов /ru доступен только на изолированном стенде.
export async function initLocale(params: LocaleParams) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale) || (locale === "ru" && !isolated)) notFound();
  setRequestLocale(locale);
  if (isolated) contentLanguage().locale = locale;
  return locale;
}

// Не наследуем canonical и текст украинской страницы в черновике перевода.
export const draftMetadata: Metadata = {
  title: "Русская версия · Предпросмотр",
  description: null,
  alternates: null,
  openGraph: { locale: "ru_UA", siteName: "Kondor PC" },
  robots: { index: false, follow: false },
};
