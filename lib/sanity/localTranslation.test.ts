import { describe, expect, it } from "vitest";
import { translateSnapshot, type Preview } from "./localTranslation";

const view: Preview = {
  version: 1,
  common: { "Доступний Full HD": "Доступный Full HD", "Тест": "Проверка", "Чорний": "Чёрный", "2 роки": "2 года" },
  byId: { dev: { "Тест": "Перевод аксессуара" } },
};
describe("Локальная версия данных Sanity", () => {
  it("оставляет оригинал и технические поля без изменений", () => {
    const source = { shortTagline: "Доступний Full HD", priceUah: 50000, sku: "Тест", slug: "Тест",
      reviews: [{ text: "Тест" }], author: { name: "Тест" }, warrantyOptions: [{ label: "2 роки" }],
      availableAddons: [{addon: { title: "Тест", description: "Тест" }}], color: "Чорний" };
    const next = translateSnapshot(source, view);
    expect(next).toEqual({ ...source, shortTagline: "Доступный Full HD",
      availableAddons: [{addon: { title: "Тест", description: "Проверка" }}] });
    expect(source.shortTagline).toBe("Доступний Full HD");
    expect(source.availableAddons[0].addon.description).toBe("Тест");
  });
  it("сохраняет пробелы, ключи и форматирование, учитывает перевод конкретного товара", () => {
    const source = { content: [{ _key: "x", text: " Тест ", marks: ["Тест"], href: "Тест" }],
      items: [{ id: "dev", name: "Тест", price: 250 }] };
    const result = translateSnapshot(source, view);
    expect(result.items[0].name).toBe("Перевод аксессуара");
    expect(result.content[0]).toEqual({ ...source.content[0], text: " Проверка " });
  });
});
