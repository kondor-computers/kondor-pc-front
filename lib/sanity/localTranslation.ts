import { cache } from "react";
import type { Locale } from "@/i18n/routing";

// Значение живёт только внутри текущего рендера. Вне страницы (API,
// generateStaticParams и фиды) всегда читается оригинальный снимок.
export const contentLanguage = cache((): { locale: Locale } => ({ locale: "uk" }));

export type Preview = {
  version: 1;
  common: Record<string, string>;
  byId: Record<string, Record<string, string>>;
};

const textFields = new Set([
  "name", "generalname", "description", "label", "title", "subtitle", "shortTagline",
  "heading", "subheading", "h1", "text", "caption", "alt", "question", "char",
  "upgradePathNotes", "displayName", "humanDescription", "heroTitle", "heroDescription",
  "internalTitle", "promoText", "preordertext", "seoTitle", "seoDescription",
  "metaTitle", "metaDescription", "opengraphTitle", "opengraphDescription",
  "keywords", "cells", "ukrName", "notes", "model", "brand", "value",
]);
const skip = new Set(["author", "reviews", "requisites", "asset", "markDefs", "marks", "redirectsFrom"]);

// Цвет, артикул и названия выбранных опций нужны для сравнения и сохранения в корзине.
// Их отображение переводит catalogLabel. Структура Portable Text не меняется.
export function translateSnapshot<T>(source: T, preview: Preview, device = false): T {
  function visit(value: unknown, key: string, id: string, group: string): unknown {
    if (skip.has(key)) return value;
    if (typeof value === "string") {
      if ((!textFields.has(key) && !(device && key === "color")) || (group === "warrantyOptions" && key === "label") ||
          (group === "addon" && key === "title")) return value;
      const text = value.trim();
      const translation = device && (group === "category" || group === "legacyCategory" || group === "badge")
        ? preview.common[text]
        : preview.byId[id]?.[text] ?? preview.common[text];
      if (!text || typeof translation !== "string" || !translation.trim()) return value;
      // В Portable Text пробелы между ссылкой, выделением и абзацем значимы.
      return value.replace(text, () => translation);
    }
    if (Array.isArray(value)) return value.map(v => visit(v, key, id, group));
    if (!value || typeof value !== "object") return value;
    const obj = value as Record<string, unknown>;
    const doc = typeof obj.id === "string" ? obj.id : id;
    return Object.fromEntries(Object.entries(obj).map(([field, v]) =>
      [field, visit(v, field, doc, key)]));
  }
  return visit(source, "", "", "") as T;
}
