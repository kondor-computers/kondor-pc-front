import { connection } from "next/server";
import { contentLanguage } from "@/lib/sanity/localTranslation";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { localEditor, publishedContent, ruEnabled } from "@/lib/isolation";
import { preparePublishedCms } from "@/lib/sanity/read";
import { routing } from "./routing";

export type LocaleParams = Promise<{ locale: string }>;

// Прямое чтение включается отдельно для согласованной сборки.
export async function initLocale(params: LocaleParams) {
  if (localEditor) await connection();
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale) || (locale === "ru" && !ruEnabled)) notFound();
  setRequestLocale(locale);
  contentLanguage().locale = locale;
  if (publishedContent) await preparePublishedCms();
  return locale;
}
