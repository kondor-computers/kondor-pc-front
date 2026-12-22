import { catalogLabel } from "@/i18n/catalogLabels";
import type { Locale } from "@/i18n/routing";
import type { CartLabels } from "./DeviceLabels";
import {
  array, devices, inspect, readiness, record, slugOf, str,
  type Approvals, type Data, type Segment,
} from "./cmsFields";
import { isActive } from "../seo/routes";

// Проекции Sanity не всегда включают _key. Если ключ есть, порядок не важен.
// Для проекций без ключей сохраняем порядок и проверяем длину исходного массива.
function corresponding(source: Data[], targets: Data[], index: number) {
  const item = source[index];
  if (!item) return;
  for (const key of ["_key", "id", "code"]) {
    if (item[key] && targets.some(t => t[key])) return targets.find(t => t[key] === item[key]);
  }
  return source.length === targets.length ? targets[index] : undefined;
}

// Переносим только разрешённые поля, уже присутствующие в проекции магазина.
// Не распространяем ru, служебные поля и не заменяем объекты/ссылки целиком.
function applyField(source: Data, target: Data, at: Segment[], transform: (value: string) => string) {
  let from = source, to = target;
  for (let i = 0; i < at.length - 1; i++) {
    const key = at[i];
    if (typeof at[i + 1] === "number" && i + 2 < at.length) {
      const index = Number(at[++i]);
      const rows = array(from[key]);
      const match = corresponding(rows, array(to[key]), index);
      if (!match) return;
      from = rows[index];
      to = match;
    } else {
      if (!to[key] || typeof to[key] !== "object") return;
      from = from[key] as Data;
      to = to[key] as Data;
    }
  }
  const last = at[at.length - 1];
  const current = to[last];
  if (typeof current === "string") to[last] = transform(current);
}

export function createCmsReader(
  docs: Data[], approvals: Approvals, render = (text: string) => text, now = Date.now(),
) {
  const rows = readiness(docs, approvals, now);
  const byId = new Map(docs.map(doc => [str(doc._id), doc]));
  const byType = new Map<string, Data>();
  const accepted = new Set<string>();
  const fields = new Map<Data, ReturnType<typeof inspect>["translations"]>();
  const routes = new Map<string, string>();
  const categories = new Map<string, Data>();
  const cart = new Map<string, CartLabels[string]>();
  const keyOf = (type: string, slug: string, prefix = "") => JSON.stringify([type, slug, prefix]);
  const duplicates = new Set<string>();
  for (const doc of docs) {
    const key = keyOf(str(doc._type), slugOf(doc), str(doc.pathPrefix));
    if (byType.has(key)) duplicates.add(key);
    byType.set(key, doc);
  }
  for (const key of duplicates) byType.delete(key);
  for (const category of docs.filter(d => d._type === "category").sort((a,b) => Number(a.pos ?? 0) - Number(b.pos ?? 0))) {
    for (const item of array(category.items)) {
      const id = str(item._ref);
      if (!categories.has(id)) categories.set(id, category);
    }
  }
  for (const [i, doc] of docs.entries()) {
    const row = rows[i];
    const info = inspect(doc, approvals[row.id]);
    fields.set(doc, info.translations);
    // После повторного согласования Studio учитывает только актуальные пути.
    if (!row.ready) continue;
    if (["build", "page", "item", "blogPost"].includes(row.type) &&
        !byType.has(keyOf(row.type, slugOf(doc), str(doc.pathPrefix)))) continue;
    accepted.add(row.id);
    if (row.type === "item") {
      const colors = new Map<string, [string, string]>();
      for (const c of array(doc.coloropts)) {
        if (c.code && c.color) colors.set(str(c.code), [str(c.color), str(c.colorRu)]);
      }
      cart.set(slugOf(doc), { name: [str(doc.name), str(doc.nameRu)], colors: Object.fromEntries(colors) });
    }
  }
  const ready = (doc: Data) => accepted.has(str(doc._id)) && isActive(str(doc.expiresAt));
  for (const [i, doc] of docs.entries()) {
    const {url, type} = rows[i];
    if (!url || !ready(doc) || type === "category" || type === "homePcTasksSection") continue;
    const path = url.slice(3) || "/";
    if (path === "/" && docs.some(d => d._type === "homePcTasksSection" && !ready(d))) continue;
    if (path === "/catalog" && docs.some(d => d._type === "category" && !ready(d))) continue;
    routes.set(path, str(doc.expiresAt));
  }

  function project(input: unknown, locale: Locale, type: string, prefix = "") {
    const ru = locale === "ru";
    const copy = structuredClone(input);
    function fill(doc: Data | undefined, target: Data) {
      if (!doc || (ru && !ready(doc))) return;
      const device = Object.hasOwn(devices, str(doc._type));
      if (device && !ru) return;
      for (const t of fields.get(doc) ?? []) {
        // Идентификаторы опций корзины остаются на языке оригинала.
        if (t.field === "warrantyOptions" && t.at.at(-1) === "label" ||
            doc._type === "buildAddon" && t.field === "title") continue;
        // Тексты Devices не интерпретируем как шаблоны цен ПК.
        if (device) applyField(doc, target, t.at, () => t.value);
        else applyField(doc, target, t.at, ru ? () => render(t.value) : render);
      }
    }
    function one(target: Data) {
      const id = str(target.id) || str(target._id);
      const doc = id ? byId.get(id) : byType.get(keyOf(type, slugOf(target), prefix));
      if (!doc || doc._type !== type || (ru && !ready(doc))) return ru ? null : target;
      fill(doc, target);
      if (type === "build") {
        // Вариант GPU — ссылка на справочник без собственных полей ru.
        if (ru) {
          for (const option of array(target.gpuOptions)) {
            const gpu = record(option.gpuDoc);
            if (typeof gpu.model === "string") gpu.model = catalogLabel(locale, gpu.model);
          }
        }
        for (const field of ["includedBenefits", "availableAddons"]) {
          const refs = array(doc[field]), items = array(target[field]);
          refs.forEach((ref, i) => {
            const dest = corresponding(refs, items, i);
            if (!dest) return;
            if (field === "includedBenefits") fill(byId.get(str(ref._ref)), dest);
            else fill(byId.get(str(record(ref.addon)._ref)), record(dest.addon));
          });
        }
      }
      if (type === "blogPost") fill(byId.get(str(record(doc.author)._ref)), record(target.author));
      if (ru && type === "page" && target.sections) {
        target.internalTitle = str(record(target.seo).metaTitle) ||
          str(array(target.sections).find(s => s._type === "heroSimple")?.h1) || slugOf(doc);
      }
      if (type === "page" && !target.sections) {
        const seo = record(doc.seo);
        const title = fields.get(doc)?.find(t => t.path === "seo.metaTitle");
        const description = fields.get(doc)?.find(t => t.path === "seo.metaDescription");
        for (const field of ["title", "label"]) {
          if (field in target && title && seo.metaTitle) target[field] = render(ru ? title.value : title.original);
        }
        if ("description" in target && description) target.description = render(ru ? description.value : description.original);
        if (target.image) fill(doc, {seo: {opengraphImage: target.image}});
      }
      if (type === "item") {
        const legacy = byId.get(str(record(doc.cat)._ref));
        fill(legacy, record(target.legacyCategory));
        fill(categories.get(id) ?? legacy, record(target.category));
        fill(byId.get(str(record(doc.badge)._ref)), record(target.badge));
        if (target.colors) {
          const coloropts = array(target.colors).map(c => ({...c, color:c.color, photos: [c.photo]}));
          fill(doc, { coloropts });
          array(target.colors).forEach((c,i) => { c.color = coloropts[i].color; });
          if (target.heroImage && coloropts[0]?.photos[0]) {
            record(target.heroImage).alt = record(coloropts[0].photos[0]).alt;
          }
        }
      }
      return target;
    }
    if (Array.isArray(copy)) return array(copy).map(one).filter(Boolean);
    return copy ? one(record(copy)) : copy;
  }
  return {
    cart: Object.fromEntries(cart), project,
    paths: () => [...routes].filter(([, expires]) => isActive(expires)).map(([path]) => path),
    paired: (path: string) => routes.has(path) && isActive(routes.get(path)),
  };
}
