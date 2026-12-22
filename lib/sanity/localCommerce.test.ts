import {describe, expect, it} from "vitest";
import {renderPrices, baseComponents} from "./localCommerce";
import {translateSnapshot} from "./localTranslation";

describe("Условия и цены из каталога", () => {
  it("обновляет цену и границы диапазона при смене цен, сохраняя технические числа", () => {
    const cards = [
      {slug:"stellar",priceUah:52800},
      {slug:"other",priceUah:60000,targetResolution:"2k"},
    ];
    const copy = {q:"STELLAR [[stellar]] ₴, 235 FPS, 2K от [[min:2k]], [[range:stellar:other]]"};
    expect(renderPrices(copy,cards).q).toBe("STELLAR 52 800 ₴, 235 FPS, 2K от 60 000, 52 800–60 000");
    cards[0].priceUah = 61000;
    expect(renderPrices(copy,cards).q).toBe("STELLAR 61 000 ₴, 235 FPS, 2K от 60 000, 60 000–61 000");
  });
  it("различает стоимость ПК и доплату, не подставляет ноль вместо пропавшей опции", () => {
    const copy = {q:"[[skyon]] + [[skyon:gpu:xt]]"};
    const card = {slug:"skyon",priceUah:99250,gpuOptions:[{id:"xt",gpuDoc:{priceUah:7500}}]};
    expect(renderPrices(copy,[card]).q).toBe("99 250 + 7 500");
    expect(() => renderPrices(copy,[{...card,gpuOptions:[]}])).toThrow("skyon:gpu:xt");
  });
  it("исправляет только базовые характеристики двух моделей", () => {
    const ram = {category:"ram",displayName:"32 GB DDR4 3200 MHz (2×16 GB)"};
    const cards = ["hyper","hyper-nova"].map(slug => ({
      slug,shortTagline:"ПК",components:[{...ram}],ramOptions:[ram],
    }));
    const fixed = baseComponents(cards);
    expect(fixed[0].components[0].displayName).toContain("16 GB DDR4");
    expect(fixed[1].components[0]).toEqual(ram);
    expect(fixed[0].ramOptions[0]).toEqual(ram);
    const updated = [{slug:"hyper",shortTagline:"ПК",components:[{...ram}],
      ramOptions:[{isDefault:true,ramDoc:{capacityGb:32}}]}];
    expect(baseComponents(updated)[0].components[0]).toEqual(ram);
  });
  it("берёт исходный перевод Devices по ID, не исправляет текст поставщика и не меняет цены", () => {
    const item = {id:"device",chars:[{name:"Матеріал",char:"Варіант"}],price:2999,color:"Чорний",slug:"type"};
    const result = translateSnapshot(item,{
      version:1,common:{},byId:{device:{"Матеріал":"Матеріал","Чорний":"Черный","Варіант":"Вариант"}}
    },true);
    expect(result).toEqual({...item,chars:[{name:"Матеріал",char:"Вариант"}],color:"Черный"});
    expect(item.color).toBe("Чорний");
  });
});
