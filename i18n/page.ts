import { connection } from "next/server";
import { contentLanguage } from "@/lib/sanity/localTranslation";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { localEditor, isolated, ruEnabled } from "@/lib/isolation";
import { routing } from "./routing";

export type LocaleParams = Promise<{ locale: string }>;

// До проверки полноты переводов /ru доступен только на изолированном стенде.
export async function initLocale(params: LocaleParams) {
  if (localEditor) await connection();
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale) || (locale === "ru" && !ruEnabled)) notFound();
  setRequestLocale(locale);
  if (isolated) contentLanguage().locale = locale;
  return locale;
}
