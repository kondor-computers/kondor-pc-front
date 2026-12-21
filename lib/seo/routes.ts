import type { Locale } from "@/i18n/routing";
import { SITE_URL } from "./constants";

export function languageTag(locale: Locale) {
  return locale === "ru" ? "ru-UA" : "uk-UA";
}

export function pageUrl(path: string, locale: Locale) {
  const clean = "/" + path.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, "");
  const base = clean.replace(/^\/ru(?=\/|$)/, "") || "/";
  return SITE_URL + (locale === "ru" ? "/ru" + (base === "/" ? "" : base) : base);
}

export function alternatesFor(path: string, locale: Locale, pair: boolean) {
  const uk = pageUrl(path, "uk");
  return {
    canonical: pageUrl(path, locale),
    ...(pair ? { languages: { "uk-UA": uk, "ru-UA": pageUrl(path, "ru"), "x-default": uk } } : {}),
  };
}

export function isActive(expiresAt?: string | null, now = Date.now()) {
  return !expiresAt || Date.parse(expiresAt) > now;
}

export function technicalQuery(params: Record<string, string | string[] | undefined>) {
  return Object.entries(params).some(
    ([key, value]) =>
      /^(min|max|games|res|sort|cat|avail|q|search|filter|page)$/i.test(key) &&
      [value].flat().some((v) => !!v?.trim() && !(key === "page" && v === "1")),
  );
}

export const noIndex = { index: false, follow: false } as const;
