import type { Build } from "@/types/build";
import type { PageSeo } from "@/types/blogPost";
import type { Locale } from "@/i18n/routing";
import { formatPrice } from "@/lib/format";

// В старых SEO-текстах есть цены на дату написания. Для предложения берём
// данные карточки. Другие числа (FPS, память, годы, гарантия) не заменяем.
const fixedPrice = /\d[\d\s]*(?:₴|грн)/i;

export function buildSeo(build: Build, all: Build[], locale: Locale): PageSeo {
  const { name, spec, seo, priceUah } = build;
  const ru = locale === "ru";
  const duplicate =
    seo?.metaTitle &&
    all.some(
      (other) =>
        other.slug !== build.slug && other.seo?.metaTitle?.trim() === seo.metaTitle?.trim(),
    );
  const title =
    name + " — " + (ru ? "игровой ПК" : "ігровий ПК") + " " + spec.cpu + " + " + spec.gpu;
  const description = [
    (ru ? "Игровой ПК " : "Ігровий ПК ") + name,
    spec.cpu + ", " + spec.gpu + ", " + spec.ram + ", " + spec.storage,
    (ru ? "Цена " : "Ціна ") + formatPrice(priceUah),
  ].join(". ") + ".";
  const usable = (s?: string) => (!duplicate && s && !fixedPrice.test(s) ? s.trim() : undefined);
  return {
    ...seo,
    metaTitle: usable(seo?.metaTitle) || title,
    metaDescription: usable(seo?.metaDescription) || description,
    opengraphTitle: usable(seo?.opengraphTitle),
    opengraphDescription: usable(seo?.opengraphDescription),
  };
}

// Для подборок нет единой цены. Убираем только фиксированный нижний
// порог и количество сборок из кратких анонсов, не затрагивая статьи.
export function listingSeo(seo?: PageSeo | null): PageSeo | null {
  if (!seo) return null;
  const clean = (text?: string) =>
    text
      ?.replace(/\s+\d+\s+(?:збірок|сборок)\s+(?:від|от)\s+[\d\s]+(?:₴|грн)\./gi, "")
      .replace(/\s+(?:Збірки|Сборки)\s+(?:від|от)\s+[\d\s]+(?:₴|грн)\./g, "")
      .replace(/\s+(?:Від|От)\s+[\d\s]+(?:₴|грн)\./g, "")
      .replace(/\s+(?:[-–—]\s+(?:ціна|цена)\s+)?(?:від|от)\s+[\d\s]+(?:₴|грн)/gi, "")
      .replaceAll("собраных ПК", "собранных ПК");
  return {
    ...seo,
    metaTitle: clean(seo.metaTitle),
    metaDescription: clean(seo.metaDescription),
    opengraphTitle: clean(seo.opengraphTitle),
    opengraphDescription: clean(seo.opengraphDescription),
  };
}
