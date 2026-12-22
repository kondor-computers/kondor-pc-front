import type { Locale } from "./routing";
import { localePath, storeHref } from "./paths";
import { SITE_URL } from "@/lib/seo/constants";

export function splitUrl(token: string) {
  const trailing = token.match(/[.,;:!?)»\]]+$/)?.[0] ?? "";
  return { href: token.slice(0, token.length - trailing.length), trailing };
}

// Текст ответа в JSON-LD и подписи в раскрытом FAQ используют один адрес.
// Не трогаем чужие домены, в том числе URL с адресом магазина в query.
export function faqText(text: string, locale: Locale) {
  return text.replace(/https?:\/\/[^\s<>"']+/gi, token => {
    const { href, trailing } = splitUrl(token);
    const path = storeHref(href);
    if (!path.startsWith("/")) return token;
    return SITE_URL + localePath(path, locale) + trailing;
  });
}
