import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import uk from "@/messages/uk.json";
import ru from "@/messages/ru.json";
import faqRu from "@/messages/faq.ru.json";
import { FAQS, localizedFaqs } from "@/lib/mock/faqs";
import { LEGAL_PAGES, legalBySlug } from "@/lib/mock/legal-pages";
import { buildNav } from "@/components/layout/nav";
import { contactFormSchema } from "@/lib/validations/contact";
import { orderSchema, customBuildSchema } from "@/lib/validations/order";
import { catalogLabel } from "./catalogLabels";
import type { UiKey } from "./ui";

function translator(locale: "uk" | "ru") {
  return createTranslator({
    locale, messages: locale === "ru" ? ru : uk, namespace: "ui",
    onError(error) { throw error; },
  });
}

describe("Локализация интерфейса магазина", () => {
  it("обе версии имеют одинаковые ключи и параметры", () => {
    const params = (s: string) => s.match(/\{(?:value\d+|days|count|suffix)\b/g)?.sort();
    for (const section of ["ui", "navigation", "errors"] as const) {
      expect(Object.keys(ru[section]).sort()).toEqual(Object.keys(uk[section]).sort());
    }
    for (const key of Object.keys(uk.ui) as UiKey[]) {
      expect(params(ru.ui[key]), key).toEqual(params(uk.ui[key]));
      for (const locale of ["uk", "ru"] as const) {
        expect(translator(locale)(key, {
          value0: 3, value1: "тест", days: 3, count: 2, suffix: "",
        }).trim().length, key).toBeGreaterThan(0);
      }
    }
  });

  it("не меняет адреса меню и технические названия", () => {
    const nav = (lang: "uk" | "ru") => buildNav(translator(lang), []);
    const urls = (items: ReturnType<typeof nav>) => items.flatMap(item =>
      "href" in item ? [item.href] : item.children.map(child => child.href));
    expect(urls(nav("ru"))).toEqual(urls(nav("uk")));
    expect(nav("ru")[0].label).toBe("Игровые ПК");
    expect(nav("uk")[0].label).toBe("Ігрові ПК");
    expect(catalogLabel("ru", "Гарантія")).toBe("Гарантия");
    expect(catalogLabel("uk", "Гарантія")).toBe("Гарантія");
    expect(catalogLabel("ru", "GeForce RTX 5070")).toBe("GeForce RTX 5070");
  });

  it("показывает состояние видеокарты на языке открытой корзины", () => {
    expect(catalogLabel("uk", "RX 6700 XT 12GB б/у")).toBe("RX 6700 XT 12GB б/в");
    expect(catalogLabel("ru", "RX 6700 XT 12GB б/в")).toBe("RX 6700 XT 12GB б/у");
  });

  it("сохраняет шаблон счётчика полноэкранной галереи", () => {
    const slots = { value0: "{index}", value1: "{total}" };
    expect(translator("uk")("slideNumber", slots)).toBe("{index} з {total}");
    expect(translator("ru")("slideNumber", slots)).toBe("{index} из {total}");
  });

  it("различает формы числительных", () => {
    const ui = translator("ru");
    expect(`${ui("upToThree")} ${ui("warrantyYears")}`).toBe("до 3 лет гарантии");
    expect([1, 2, 3, 5, 11, 21].map(days => ui("buildDays", { days }))).toEqual([
      "Соберём за 1 день", "Соберём за 2 дня", "Соберём за 3–5 рабочих дней", "Соберём за 5 дней",
      "Соберём за 11 дней", "Соберём за 21 день",
    ]);
  });

  it("сохраняет правила валидации и переводит ошибки", () => {
    for (const schema of [contactFormSchema, orderSchema, customBuildSchema]) {
      const issues = (lang: "uk" | "ru") => schema(translator(lang)).safeParse({
        name: "", phone: "", message: "", customerName: "", customerPhone: "", customerTelegram: "",
      }).error!.issues;
      expect(issues("uk").map(i => i.path)).toEqual(issues("ru").map(i => i.path));
      expect(issues("ru")[0].message).toBe(schema === contactFormSchema ? "Введи имя" : "Введи имя и фамилию");
      expect(issues("uk")[0].message).toContain("Введіть");
    }
  });

  it("ответ о GTA VI отделяет прогноз от тестирования", () => {
    for (const locale of ["uk", "ru"] as const) {
      const answer = localizedFaqs(locale).find(f => f.key === "b-gta6")?.answer;
      expect(answer).toMatch(/прогноз/i);
      expect(answer).toMatch(/после тестирования|після тестування/i);
    }
  });

  it("статические FAQ и юридические страницы сохраняют идентификаторы и подстановки", () => {
    expect(Object.keys(faqRu).sort()).toEqual(FAQS.map(f => f.key).sort());
    expect(localizedFaqs("ru").map(f => f.key)).toEqual(localizedFaqs("uk").map(f => f.key));
    for (const page of LEGAL_PAGES) {
      const other = legalBySlug(page.slug, "ru")!;
      const placeholders = (doc: unknown) => JSON.stringify(doc).match(/\{\{\w+\}\}/g)?.sort();
      expect(placeholders(other)).toEqual(placeholders(page));
      expect(other.title).not.toBe(page.title);
      expect(other.body.length).toBe(page.body.length);
    }
  });
});
