import { contentLanguage } from "@/lib/sanity/localTranslation";
import { languageTag, pageUrl } from "./routes";

// Язык текущего серверного рендера. Не зависит от Host и заголовков запроса.
export function seoLocale() {
  const { locale } = contentLanguage();
  return {
    locale,
    ru: locale === "ru",
    language: languageTag(locale),
    url: (path: string) => pageUrl(path, locale),
  };
}
