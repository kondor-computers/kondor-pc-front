import { expect, it, vi } from "vitest";
import { review, type Data } from "./cmsFields";
import { publishedCms, pricesQuery } from "./publishedCms";
import { pcQueries, devicesQuery } from "./cmsQueries";

function clients(main: Data[], items: Data[]) {
  const shop = {fetch: vi.fn(async (query: string) => {
    if (query === pricesQuery) return [{slug: "atlas", priceUah: 51500}];
    if (pcQueries.includes(query)) return main.filter(d => query.includes(JSON.stringify(d._type)));
    throw Error("Unexpected PC query");
  })};
  const devices = {fetch: vi.fn(async (query: string) => {
    if (query !== devicesQuery) throw Error("Unexpected devices query");
    return items;
  })};
  type Client = Parameters<typeof publishedCms>[0];
  return [shop as typeof shop & Client, devices as typeof devices & Client] as const;
}

it("читает две CMS, цены и допуски раздельно, без локального словаря", async () => {
  const pc = {_id:"a", _type:"build", slug:"atlas", shortTagline:"Збірка",
    ru:{shortTagline:"Сборка за [[atlas]] ₴"}};
  Object.assign(pc.ru, review(pc, "approved"));
  const item = {_id:"m", _type:"item", slug:"mouse", name:"Миша", nameRu:"Мышь"};
  const [a,b] = clients([pc],[item]);
  const cms = await publishedCms(a,b,{m:review(item,"approved")});
  for (const fetch of [a.fetch,b.fetch]) for (const call of fetch.mock.calls) {
    expect(call.at(2)).toMatchObject({perspective:"published"});
  }
  expect(cms.project({slug:"atlas",shortTagline:"Збірка"},"ru","build")).toMatchObject({shortTagline:"Сборка за 51 500 ₴"});
  expect(cms.project({id:"m",name:"Миша"},"ru","item")).toMatchObject({name:"Мышь"});
  pc.shortTagline="Новий текст";
  const changed=await publishedCms(a,b,{});
  expect(changed.paired("/pk/atlas")).toBe(false);
  expect(changed.paired("/catalog/mouse")).toBe(false);
});

it("при отключении RU сохраняет цены UA и после возврата восстанавливает пары", async () => {
  const build = {_id:"a", _type:"build", slug:"atlas", shortTagline:"Від [[atlas]] ₴",
    ru:{shortTagline:"От [[atlas]] ₴"}};
  Object.assign(build.ru, review(build, "approved"));
  const [shop, devices] = clients([build], []);
  const card = {slug:"atlas", shortTagline:build.shortTagline};
  const ua = await publishedCms(shop, devices, "ua-only");
  expect(devices.fetch).not.toHaveBeenCalled();
  expect(ua.project(card, "uk", "build")).toMatchObject({shortTagline:"Від 51 500 ₴"});
  expect(ua.paths()).toEqual([]);
  expect(ua.paired("/pk/atlas")).toBe(false);
  expect(ua.project(card, "ru", "build")).toBeNull();
  const restored = await publishedCms(shop, devices, "published");
  expect(restored.paired("/pk/atlas")).toBe(true);
  expect(restored.project(card, "ru", "build")).toMatchObject({shortTagline:"От 51 500 ₴"});
});

it("не принимает черновики, версии и смешанные источники", async () => {
  for (const id of ["drafts.a","versions.v.a"]) {
    await expect(publishedCms(...clients([{_id:id,_type:"game"}],[]),{})).rejects.toThrow();
    await expect(publishedCms(...clients([],[{_id:id,_type:"item"}]),"published")).rejects.toThrow();
  }
  await expect(publishedCms(...clients([],[{_id:"a",_type:"build"}]),{})).rejects.toThrow();
});

it("следует текущей публикации Devices, сохраняет цены и наличие на обоих языках", async () => {
  const item = {_type:"item", _id:"kb", slug:"keys", name:"Клавіатура", nameRu:"Клавиатура",
    description:"Опис",descriptionRu:"Описание",preorder:true,preordertext:"У травні",preordertextRu:"В мае",
    outOfStock:false, badge:{_ref:"tag"}};
  const badge = {_type:"badge", _id:"tag", text:"Знижка",textRu:"Скидка"};
  const pc = {_type:"build",_id:"pc",slug:"alpha",shortTagline:"ПК",ru:{shortTagline:"ПК",status:"draft"}};
  const [a,b] = clients([pc],[item,badge]);
  const initial = await publishedCms(a,b,"published");
  expect(initial.paired("/pk/alpha")).toBe(false);
  expect(initial.paired("/catalog/keys")).toBe(true);
  item.nameRu = "Новая клавиатура";
  item.descriptionRu = "Обновлённое описание [[keys]]";
  item.description = "Оновлений опис";
  item.outOfStock = true;
  badge.textRu = "Акция";
  const updated = await publishedCms(a,b,"published");
  const source = {id:"kb", name:item.name, description:item.description, badge:{text:badge.text},
    price:3299, priceDiscount:2999, preorder:true, outOfStock:item.outOfStock};
  expect(updated.project(source,"ru","item")).toEqual({...source,name:item.nameRu,
    description:item.descriptionRu,badge:{text:"Акция"}});
  expect(updated.project(source,"uk","item")).toEqual(source);
  expect(updated.cart.keys.name).toEqual([item.name,item.nameRu]);
  expect(initial.cart.keys.name[1]).toBe("Клавиатура");
  item.outOfStock = false;
  item.preordertextRu = "В июне";
  const restored = await publishedCms(a,b,"published");
  expect(restored.project([{...source,outOfStock:false,preordertext:item.preordertext}],"ru","item"))
    .toMatchObject([{outOfStock:false,preordertext:"В июне"}]);
  item.descriptionRu = " ";
  const missing = await publishedCms(a,b,"published");
  expect(missing.paired("/catalog/keys")).toBe(false);
  expect(missing.project(source,"uk","item")).toEqual(source);
  expect(missing.project(source,"ru","item")).toBeNull();
});

it("баннер Devices с тем же адресом не блокирует товар и не попадает в корзину", async () => {
  const item = {_type:"item", _id:"m", name:"Миша", nameRu:"Мышь", slug:"mouse"};
  const banner = {...item, _id:"b", showonmain:true, nameRu:"Баннер"};
  const approvals = {m:review(item,"approved"), b:review(banner,"approved")};
  const cms = await publishedCms(...clients([], [item,banner]), approvals);
  expect(cms.paired("/catalog/mouse")).toBe(true);
  expect(cms.cart.mouse.name[1]).toBe("Мышь");
  expect((await publishedCms(...clients([], [banner]), approvals)).paths()).toEqual([]);
});

it("общая игра без переводимого текста доступна, пустой перевод описания блокирует её",async()=>{
  for (const [extra, expected] of [[{},true],[{enabled:false},false],[{description:"Опис"},false]] as const) {
    const cms=await publishedCms(...clients([{_type:"game",_id:"game",...extra}],[]),{});
    expect(cms.project([{id:"game"}],"ru","game")).toHaveLength(expected?1:0);
  }
});
