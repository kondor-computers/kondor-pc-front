import { describe, expect, it } from "vitest";
import { parseFiltersFromParams as accessories } from "./accessoryFilters";
import {
  countActiveFilters, filtersToQueryString, highlightGamesForFilters,
  parseFiltersFromParams as pcs,
} from "./pkFilters";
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

  it("возвращает все игры для пустого или устаревшего списка", () => {
    for (const value of ["", ["", " "], "unknown"]) {
      const filters = pcs({ games: value }, games);
      expect(filters).toEqual(pcs({}, games));
      expect(countActiveFilters(filters)).toBe(0);
      expect(filtersToQueryString(filters)).toBe("");
    }
  });

  it("сохраняет остальные параметры при выборе игр и снятии последней отметки", () => {
    const filters = pcs({ min: "40", res: "4k", sort: "price_desc" }, games);
    for (const gameSlugs of [["cs2"], ["cs2", "warzone"], ["warzone"], []]) {
      const query = new URLSearchParams(filtersToQueryString({ ...filters, gameSlugs }));
      expect(query.get("games")).toBe(gameSlugs.length ? gameSlugs.join(",") : null);
      const restored = pcs(Object.fromEntries(query), games);
      expect(restored).toEqual({ ...filters, gameSlugs });
      if (gameSlugs.length) expect(highlightGamesForFilters(restored)).toEqual(gameSlugs);
    }
  });

  it("сохраняет смысл пустых фильтров аксессуаров и явного отсутствия выбора", () => {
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
