import { describe, expect, it } from "vitest";
import { parseFiltersFromParams as accessories } from "./accessoryFilters";
import { parseFiltersFromParams as pcs } from "./pkFilters";
import { technicalQuery } from "@/lib/seo/routes";

const games = new Set(["cs2", "warzone"]);
const categories = new Set(["mouse", "keyboard"]);
const bounds = { min: 0, max: 5000 };

describe("Параметры каталога из Next.js", () => {
  it("объединяет повторные ключи и списки игр без дублей", () => {
    const params = { games: ["", "cs2", "warzone,cs2", "unknown"] };
    expect(pcs(params, games)).toEqual(pcs({ games: "cs2,warzone" }, games));
    expect(technicalQuery(params)).toBe(true);
  });

  it("поддерживает одновременный выбор категорий и наличия", () => {
    const params = { cat: ["mouse", "keyboard,mouse"], avail: ["pre-order", "in-stock"] };
    expect(accessories(params, categories, bounds)).toEqual(
      accessories({ cat: "mouse,keyboard", avail: "pre-order,in-stock" }, categories, bounds),
    );
    expect(technicalQuery(params)).toBe(true);
  });

  it("сохраняет смысл пустых фильтров и явного отсутствия выбора", () => {
    expect(pcs({ games: ["", " "] }, games)).toEqual(pcs({ games: "" }, games));
    expect(accessories({ cat: ["", " "], avail: ["", ""] }, categories, bounds))
      .toEqual(accessories({}, categories, bounds));
    expect(accessories({ avail: ["", "none"] }, categories, bounds).availability).toEqual([]);
  });

  it("у одиночных параметров использует первое непустое значение", () => {
    const params = { min: ["", "40", "80"], max: ["120", "60"], sort: ["price_asc", "popular"] };
    expect(pcs(params, games)).toMatchObject({ budget: [40, 120], sort: "price_asc" });
    expect(accessories(params, categories, bounds)).toMatchObject({
      priceRange: [40, 120], sort: "price_asc",
    });
  });
});
