import { describe, expect, it } from "vitest";
import { checkedOrigin, LOCAL_ORIGIN, PUBLIC_ORIGIN } from "./origin";
import { alternatesFor, pageUrl, technicalQuery } from "./routes";
import { sitemapXml, robotsText } from "./discovery";
import { buildSeo, listingSeo } from "./offerText";
import { BUILDS } from "@/lib/mock/builds";
import type { Build } from "@/types/build";

describe("Адреса двух языков", () => {
  it("доверяет только основному домену или локальному адресу", () => {
    expect(checkedOrigin(true, PUBLIC_ORIGIN)).toBe(LOCAL_ORIGIN);
    expect(checkedOrigin(false, PUBLIC_ORIGIN + "/")).toBe(PUBLIC_ORIGIN);
    for (const host of [
      undefined,
      LOCAL_ORIGIN,
      PUBLIC_ORIGIN + ".invalid",
      PUBLIC_ORIGIN + "/ru",
    ]) {
      expect(() => checkedOrigin(false, host)).toThrow();
    }
  });

  it("связывает соответствующие страницы в обе стороны без параметров", () => {
    const uk = alternatesFor("/pk/stellar?utm_source=test", "uk", true);
    const ru = alternatesFor("/ru/pk/stellar#spec", "ru", true);
    expect(uk.languages).toEqual(ru.languages);
    expect(ru.languages).toEqual({
      "uk-UA": uk.canonical,
      "ru-UA": ru.canonical,
      "x-default": LOCAL_ORIGIN + "/pk/stellar",
    });
    expect(ru.canonical).toBe(LOCAL_ORIGIN + "/ru/pk/stellar");
    expect(pageUrl("/", "ru")).toBe(LOCAL_ORIGIN + "/ru");
    expect(pageUrl("/ru/", "uk")).toBe(LOCAL_ORIGIN + "/");
    expect(alternatesFor("/pk", "uk", false).languages).toBeUndefined();
  });

  it("отличает фильтры, повторные параметры и пагинацию от меток", () => {
    expect(technicalQuery({ page: "1", utm_source: "test", fbclid: "id" })).toBe(false);
    for (const query of [
      { q: "test" },
      { sort: ["", "price"] },
      { page: "2" },
      { min: "10" },
      { cat: "pc" },
    ]) {
      expect(technicalQuery(query)).toBe(true);
    }
  });

  it("исключает просроченные предложения, служебные страницы, дубли и неполные пары", () => {
    const xml = sitemapXml(
      {
        pk: [{ slug: "atlas" }, { slug: "atlas" }],
        catalog: [{ slug: "a&b" }],
        blog: [],
        "game-pc": [{ slug: "cs2" }],
        promo: [
          { slug: "old", expiresAt: "2025-01-01" },
          { slug: "new", expiresAt: "2027-01-01" },
          { slug: "bad", expiresAt: "invalid" },
        ],
      },
      (path) => path !== "/game-pc/cs2",
      Date.parse("2026-01-01"),
    );
    expect(xml.match(/\/pk\/atlas</g)).toHaveLength(2);
    expect(xml).toContain("/catalog/a&amp;b");
    expect(xml).toContain("/game-pc/cs2");
    expect(xml).toContain("/ru/promo/new");
    expect(xml).toContain("/ru/legal/publichna-oferta");
    expect(xml).not.toMatch(/ru\/game-pc|promo\/(old|bad)|styleguide|rezultat|oformlennya|lastmod/);
  });

  it("закрывает стенд, оставляя ресурсы и страницы с noindex доступными для обхода после выпуска", () => {
    expect(robotsText(true)).toBe("User-agent: *\nDisallow: /\n");
    expect(robotsText(false)).toContain("Sitemap: ");
    expect(robotsText(false)).not.toMatch(/_next|oformlennya|styleguide/);
  });
});

describe("Согласованность SEO с каталогом", () => {
  const product: Build = {
    ...BUILDS[0],
    slug: "vega",
    name: "VEGA",
    priceUah: 53750,
    shortTagline: "Full HD",
    spec: { ...BUILDS[0].spec, cpu: "Intel Core i3", gpu: "RTX 5050", ram: "16 GB" },
    seo: {
      metaTitle: "Игровой ПК",
      metaDescription: "От 45 000 ₴",
      opengraphTitle: "ПК за 45 000 ₴",
    },
  };
  it("берёт цену из карточки без изменения исходника", () => {
    const result = buildSeo(product, [product], "ru");
    expect(result.metaDescription?.replaceAll(/\s/g, "")).toContain("53750₴");
    expect(result.metaTitle).toBe(product.seo?.metaTitle);
    expect(result.metaDescription).not.toContain(product.shortTagline);
    expect(result.opengraphTitle).toBeUndefined();
    expect(product.seo?.metaDescription).toContain("45 000");
  });
  it("различает модели с одинаковыми заголовками в CMS", () => {
    const other: Build = { ...product, slug: "hyper" };
    const result = buildSeo(product, [product, other], "uk");
    expect(result.metaTitle).toContain("VEGA");
    expect(result.metaTitle).toContain("Intel Core i3");
  });
  it("убирает устаревшие пороги из анонсов, сохраняя технические цифры", () => {
    expect(
      listingSeo({ metaDescription: "CS2 при 144 Гц. 40 сборок от 37 490 ₴. 2K." })
        ?.metaDescription,
    ).toBe("CS2 при 144 Гц. 2K.");
    expect(listingSeo({ metaTitle: "Ігрові ПК - ціна від 37 490 ₴" })?.metaTitle).toBe("Ігрові ПК");
  });
});
