import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

const dictionaries = {
  uk: () => import("../messages/uk.json"),
  ru: () => import("../messages/ru.json"),
};

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return { locale, messages: (await dictionaries[locale]()).default, timeZone: "Europe/Kyiv" };
});
