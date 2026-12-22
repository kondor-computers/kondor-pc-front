import type { SanityClient } from "@sanity/client";
import { createCmsReader } from "./cmsReader";
import { devices, inspect, pc, str, type Approvals, type Data } from "./cmsFields";
import { devicesQuery, pcQueries } from "./cmsQueries";
import { priceRenderer } from "./localCommerce";
import { SANITY_REVALIDATE_SECONDS } from "./revalidate";

// Только цены, которые нужны для подстановки в тексты. Не запрашиваем отзывы и медиа.
export const pricesQuery = `*[_type=="build" && defined(slug.current)]{
  "slug":slug.current,priceUah,status,targetResolution,
  cpuOptions[]{id,"cpuDoc":cpu->{priceUah}},
  gpuOptions[]{id,"gpuDoc":gpu->{priceUah}},
  ramOptions[]{id,"ramDoc":ram->{priceUah}},
  ssdOptions[]{id,priceDelta}
}`;

type Source = Pick<SanityClient, "fetch">;
type Prices = Parameters<typeof priceRenderer>[0];
const options = (...tags: string[]) => ({
  perspective: "published" as const,
  next: { tags, revalidate: SANITY_REVALIDATE_SECONDS },
});

function validate(docs: Data[], allowed: typeof pc) {
  for (const doc of docs) {
    if (!doc._id || /^(drafts|versions)\./.test(str(doc._id)) ||
        !Object.hasOwn(allowed, str(doc._type))) throw Error("Недопустимый документ CMS");
  }
}

// Для Devices решение о выпуске пары принимает их CMS. Допуск действует
// только в рамках текущего ответа published. В обе CMS ничего не записываем.
function publishedDevicePairs(items: Data[]): Approvals {
  const pairs: Approvals = Object.create(null);
  for (const item of items) {
    const { missing, sourceHash, translationHash } = inspect(item);
    if (!missing.length) {
      pairs[str(item._id)] = { status: "approved", sourceHash, translationHash };
    }
  }
  return pairs;
}

export async function publishedCms(shop: Source, accessories: Source, devicePolicy: Approvals | "published" | "ua-only") {
  const [groups, items, prices] = await Promise.all([
    Promise.all(pcQueries.map(query => shop.fetch<Data[]>(query, {}, options(
      "sanity:pc:builds", "sanity:pc:games", "landings:all", "blog:posts",
      "blog:page", "site-seo", "sanity:homePcTasksSection")))),
    devicePolicy === "ua-only" ? [] : accessories.fetch<Data[]>(devicesQuery, {}, options("sanity:items", "sanity:categories")),
    shop.fetch<Prices>(pricesQuery, {}, options("sanity:pc:builds")),
  ]);
  const main = groups.flat();
  validate(main, pc);
  if (devicePolicy === "ua-only") {
    // Украинские тексты используют шаблоны цен даже при полном отключении RU.
    const reader = createCmsReader(main.map(doc => ({...doc, ru: undefined})), {}, priceRenderer(prices));
    return {...reader, paired: () => false, paths: () => []};
  }
  validate(items, devices);
  const docs = [...main, ...items];
  if (new Set(docs.map(d => d._id)).size !== docs.length) throw Error("Повтор ID между CMS");
  const approvals = devicePolicy === "published" ? publishedDevicePairs(items) : devicePolicy;
  // Как в ALL_ITEMS, баннеры главной Devices не являются карточками магазина.
  return createCmsReader(docs.filter(d => d._type !== "item" || d.showonmain !== true),
    approvals, priceRenderer(prices));
}
