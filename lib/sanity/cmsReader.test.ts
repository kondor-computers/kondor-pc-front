import { describe, expect, it } from "vitest";
import { review, type Data } from "./cmsFields";
import { createCmsReader } from "./cmsReader";
import { alternatesFor } from "../seo/routes";
import { sitemapXml } from "../seo/discovery";

function build() {
  const d = {
    _id: "pc1", _type: "build", slug: { current: "alpha" },
    shortTagline: "Ігровий ПК", ru: { shortTagline: "Игровой ПК" } as Data,
  };
  Object.assign(d.ru, review(d, "approved"));
  return d;
}
const card = { slug: "alpha", shortTagline: "Ігровий ПК", priceUah: 1234 };

describe("Данные обеих CMS без словаря предпросмотра", () => {
  it("оставляет свежую подпись UA и подставляет цены в шаблоны обеих версий", () => {
    const doc = build();
    expect(createCmsReader([doc], {}).project({...card,shortTagline:"Нові дані"}, "uk", "build"))
      .toMatchObject({shortTagline:"Нові дані"});
    doc.shortTagline += " [[alpha]]";
    doc.ru.shortTagline = "Игровой ПК [[alpha]]";
    Object.assign(doc.ru, review(doc, "approved"));
    const cms = createCmsReader([doc], {}, s => s.replace("[[alpha]]", "1234"));
    const source = {...card, shortTagline:doc.shortTagline};
    expect(cms.project(source, "uk", "build")).toMatchObject({shortTagline:"Ігровий ПК 1234"});
    expect(cms.project(source, "ru", "build")).toMatchObject({shortTagline:"Игровой ПК 1234"});
  });
  it.each(["draft", "review", "missing", "stale", "edited"])("при статусе %s сохраняет UA без RU в ссылках и карте", status => {
    const doc = build();
    if (status === "stale") doc.shortTagline += "!";
    else if (status === "edited") doc.ru.shortTagline = "Новый текст";
    else doc.ru.status = status;
    const cms = createCmsReader([doc], {});
    const paired = cms.paired("/pk/alpha");
    expect(paired).toBe(false);
    expect(alternatesFor("/pk/alpha", "uk", paired).languages).toBeUndefined();
    const xml = sitemapXml({pk: [card], catalog: [], blog: [], "game-pc": [], promo: []}, cms.paired);
    expect(xml).toContain("/pk/alpha</loc>");
    expect(xml).not.toContain("/ru/");
    expect(cms.project([card], "uk", "build")).toHaveLength(1);
    expect(cms.project([card], "ru", "build")).toEqual([]);
  });

  it("использует одобренное поле, сохраняет цену и исходный объект", () => {
    const cms = createCmsReader([build()], {});
    expect(cms.paired("/pk/alpha")).toBe(true);
    expect(cms.project([card], "ru", "build")).toEqual([{...card, shortTagline: "Игровой ПК"}]);
    expect(cms.project([card], "uk", "build")).toEqual([card]);
    expect(card.shortTagline).toBe("Ігровий ПК");
  });

  it("после повторного одобрения не применяет переводы удалённых элементов", () => {
    const doc = build();
    doc.ru.gallery = [{_key:"old", sourcePath:"gallery[removed].alt", value:"Старый текст"}];
    Object.assign(doc.ru, review(doc, "approved"));
    const cms = createCmsReader([doc], {});
    expect(cms.paired("/pk/alpha")).toBe(true);
    expect(cms.project(card, "ru", "build")).not.toHaveProperty("gallery");
  });

  it("выбирает разные переводы одинакового текста по ключу, не меняет разметку и порядок", () => {
    const doc = build();
    const components = ["a", "b"].map(_key => ({_key, humanDescription: "Опис"}));
    doc.ru.components = ["a", "b"].map((_key, i) => ({
      _key, sourcePath: "components[" + _key + "].humanDescription", value: "Описание " + i,
    }));
    const src = {...doc, components};
    Object.assign(doc.ru, review(src, "approved"));
    const cms = createCmsReader([src], {});
    const result = cms.project({...card, components: [...components].reverse()}, "ru", "build");
    expect(result).toMatchObject({components: [
      {_key: "b", humanDescription: "Описание 1"}, {_key: "a", humanDescription: "Описание 0"},
    ]});
  });

  it("читает поля Devices и варианты по коду, проверяет независимый допуск", () => {
    const item = {
      _type: "item", _id: "m", slug: "mouse", name: "Миша", nameRu: "Мышь",
      chars: [{_key: "a", name: "Колір", nameRu: "Цвет", char: "Синій", charRu: "Синий"}],
      coloropts: [{_key: "b", code: "B", color: "Синій", colorRu: "Синий"}],
    };
    const source = {
      id: "m", slug: "mouse", name: "Миша", price: 800, chars: [{name:"Колір", char:"Синій"}],
      colors: [{code:"B", color:"Синій"}],
    };
    const approvals = {m: review(item, "approved")};
    const cms = createCmsReader([item], approvals);
    expect(cms.project(source, "uk", "item")).toEqual(source);
    expect(cms.project(source, "ru", "item")).toEqual({...source, name:"Мышь",
      chars:[{name:"Цвет", char:"Синий"}], colors:[{code:"B", color:"Синий"}]});
    expect(cms.cart.mouse.colors.B).toEqual(["Синій", "Синий"]);
    expect(createCmsReader([item], {}).project(source, "ru", "item")).toBeNull();
    expect(createCmsReader([{...item, nameRu:""}], approvals).paired("/catalog/mouse")).toBe(false);
  });

  it("отзывает пару при недоступности связанного документа и неоднозначном адресе", () => {
    const linked = {...build(), includedBenefits:[{_ref:"unknown"}]};
    expect(createCmsReader([linked], {}).paired("/pk/alpha")).toBe(false);
    expect(createCmsReader([build(), {...build(), _id:"other"}], {}).paired("/pk/alpha")).toBe(false);
  });
});
