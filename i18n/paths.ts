import type { Locale } from "./routing";

// На входе только локальный путь. Query и hash не участвуют в выборе языка.
export function localePath(path: string, locale: Locale) {
  const match = /^(\/[^?#]*)(.*)$/.exec(path);
  if (!match || match[1].includes("\\") || match[1].includes("//")) return "/";
  const base = match[1].replace(/^\/(ru|uk)(?=\/|$)/, "") || "/";
  return (locale === "ru" ? "/ru" + (base === "/" ? "" : base) : base) + match[2];
}

// Устаревшие ссылки в опубликованных текстах обеих CMS. Меняем только
// точные пути при выводе, сохраняя параметры и фрагменты.
export const legacyStorePaths: ReadonlyMap<string, string> = new Map([
  ["/game-pc/stalker2", "/game-pc/stalker-2"],
  ["/game-pc/world-of-tanks", "/game-pc/world-tanks"],
  ["/blog/kupyty-pk-dlya-cs2", "/blog/skilky-fps-cs2"],
]);

// next-intl сам добавляет префикс языка к внутреннему пути.
export function storeHref(href: string) {
  const relative = href.replace(/^https?:\/\/(?:www\.)?kondorpc\.com\.ua(?=\/|[?#]|$)/i, "");
  const raw = relative !== href && !relative.startsWith("/") ? "/" + relative : relative;
  if (!raw.startsWith("/") || raw.startsWith("//")) return href;
  const path = localePath(raw, "uk");
  const name = path.split(/[?#]/, 1)[0];
  const target = legacyStorePaths.get(name.replace(/\/$/, ""));
  return target ? target + path.slice(name.length) : path;
}

export function translationAvailable(paths: string[] | null, href: string) {
  if (!paths) return true;
  const path = localePath(storeHref(href), "uk").split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  return path === "/oformlennya" || path === "/oformlennya/uspikh" || paths.includes(path);
}
