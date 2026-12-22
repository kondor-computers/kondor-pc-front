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

it("не принимает черновики, версии и смешанные источники", async () => {
  for (const id of ["drafts.a","versions.v.a"]) {
    await expect(publishedCms(...clients([{_id:id,_type:"game"}],[]),{})).rejects.toThrow();
  }
  await expect(publishedCms(...clients([],[{_id:"a",_type:"build"}]),{})).rejects.toThrow();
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
