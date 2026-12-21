import type { Locale } from "./routing";

// На входе только локальный путь. Query и hash не участвуют в выборе языка.
export function localePath(path: string, locale: Locale) {
  const match = /^(\/[^?#]*)(.*)$/.exec(path);
  if (!match || match[1].includes("\\") || match[1].includes("//")) return "/";
  const base = match[1].replace(/^\/(ru|uk)(?=\/|$)/, "") || "/";
  return (locale === "ru" ? "/ru" + (base === "/" ? "" : base) : base) + match[2];
}

// Ссылки из CMS могут содержать полный адрес магазина.
export function storeHref(href: string) {
  const relative = href.replace(/^https?:\/\/(?:www\.)?kondorpc\.com\.ua(?=\/|$)/i, "") || "/";
  if (!relative.startsWith("/") || relative.startsWith("//")) return href;
  return localePath(relative, "uk");
}
