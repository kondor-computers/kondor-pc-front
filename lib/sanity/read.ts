import { cache } from "react";
import { baseComponents, priceRenderer, renderPrices, type Copy } from "./localCommerce";
import type { CartLabels } from "./DeviceLabels";

import { existsSync, readFileSync } from "node:fs";
import { contentLanguage, translateSnapshot, type Preview } from "./localTranslation";
import type { FilteredResponseQueryOptions, SanityClient } from "@sanity/client";
import { isolated, localEditor, publishedRu } from "@/lib/isolation";
import { publishedCms } from "./publishedCms";
import devicesCandidate from "./devicesCandidate.json";
import { sanityPcClient as pc } from "@/lib/sanity-pc/client";
import { sanityClient as devices } from "./client";
import { contentClient as content } from "./contentClient";
import { ALL_BLOG_POSTS_QUERY, ALL_BLOG_POST_SLUGS_QUERY } from "./blogQueries";
import { LANDING_NAV_BY_PREFIX, LANDING_PREVIEWS_BY_PREFIX } from "./landingQueries";

import { createCmsReader } from "./cmsReader";
import { str, type Approvals, type Data } from "./cmsFields";
import { SITE_SEO_BY_DOCUMENT_ID } from "./siteSeoQueries";
import { SITE_SEO_CONFIG } from "./siteSeoConfig";

// Только серверные отпечатки утверждённых полей Devices. Без допуска карточки RU закрыты.
const deviceApprovals: Approvals = process.env.KONDOR_ACCEPT_DEVICES_49 === "1"
  ? Object.fromEntries(Object.entries(devicesCandidate).map(([id, hashes]) =>
    [id, { ...hashes, status: "approved" }]))
  : {};
const requestCms = cache((): { reader?: ReturnType<typeof createCmsReader> } => ({}));
const loadPublished = cache(() => publishedCms(pc, devices, deviceApprovals));
export async function preparePublishedCms() {
  if (!publishedRu) return;
  const cms = await loadPublished();
  requestCms().reader = cms;
  return cms;
}

// Имитация утверждения только на локальных копиях.
let rehearsal: ReturnType<typeof createCmsReader> | undefined;
export function localCms() {
  if (publishedRu) return requestCms().reader;
  if (!isolated || process.env.KONDOR_CMS_REHEARSAL !== "1") return;
  if (localEditor) return readEditor();
  return rehearsal ??= createReader({});
}

// Одна версия документа на весь рендер, включая SEO. Черновики не выводятся.
const readEditor = cache(() => {
  const file = ".local/editor-state.json";
  const state = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { applied: {} };
  return createReader(state.applied);
});

function createReader(applied: Record<string, Data>) {
  const data = JSON.parse(readFileSync(".local/cms-rehearsal.json", "utf8")) as {
    format: string; pc: Data[]; devices: Data[]; simulation: Approvals;
  };
  if (data.format !== "local-rehearsal-v1") throw Error("Неизвестный формат репетиции CMS");
  const docs = data.pc.map(d => ({
    ...d, ru: {...(d.ru as Data), ...data.simulation[str(d._id)]},
    ...applied[str(d._id)],
  }));
  const builds = loadEntries().find(e => Array.isArray(e.result) && e.result[0]?.assemblyDays)?.result;
  if (!Array.isArray(builds)) throw Error("Отсутствуют локальные цены");
  return createCmsReader([...docs, ...data.devices], data.simulation, priceRenderer(builds));
}

function readProjection(entry: Entry, isDevice: boolean) {
  const cms = localCms();
  if (!cms) return localResult(entry.result, isDevice);
  return baseComponents(projectCms(cms, entry));
}

function projectCms(cms: ReturnType<typeof createCmsReader>, entry: Entry) {
  const {query, params, result} = entry;
  // Тип корневого документа определяется по запросу, а не по содержимому перевода.
  const type = query === SITE_SEO_BY_DOCUMENT_ID ? str(params.documentId)
    : query.match(/^\s*\*\[\s*_type\s*==\s*"([a-zA-Z]+)"/)?.[1];
  if (!type || (query === SITE_SEO_BY_DOCUMENT_ID && !Object.hasOwn(SITE_SEO_CONFIG, type))) {
    throw Error("Неизвестный тип проекции CMS");
  }
  if (type === "paymentRequisites" || type === "siteContacts") return structuredClone(result);
  return cms.project(result, contentLanguage().locale, type, str(params.prefix));
}

type Params = Record<string, unknown>;
type Entry = { project: string; query: string; params: Params; result: unknown };
let snapshot: Entry[] | undefined;
let preview: Preview | undefined;
function loadPreview() {
  const filename = ".local/ru-preview.json";
  if (!preview && existsSync(filename)) {
    const data = JSON.parse(readFileSync(filename, "utf8")) as Preview;
    if (data.version !== 1) throw new Error("Неизвестная версия пакета переводов");
    preview = data;
  }
  return preview;
}

type ShopCopy = { version: 1; uk: Copy; ru: Copy; devices: Preview; cart: CartLabels; preorder: Record<string, [string,string]> };
let shop: ShopCopy | null | undefined;
function loadShop() {
  if (!isolated) return null;
  if (shop !== undefined) return shop;
  const path = ".local/shop-copy.json";
  if (!existsSync(path)) return shop = null;
  const data = JSON.parse(readFileSync(path, "utf8")) as ShopCopy;
  if (data.version !== 1) throw Error("Неизвестная версия словаря магазина");
  const builds = loadEntries().find(e => Array.isArray(e.result) && e.result[0]?.assemblyDays)?.result;
  if (!Array.isArray(builds)) throw Error("Нет цен в снимке каталога");
  return shop = { ...data, uk: renderPrices(data.uk, builds), ru: renderPrices(data.ru, builds) };
}

export function deviceCartLabels() {
  return localCms()?.cart ?? loadShop()?.cart ?? {};
}

function localResult(result: unknown, isDevice = false) {
  const language = contentLanguage().locale;
  const data = loadShop();
  if (isDevice) {
    const product = language === "ru" && data
      ? translateSnapshot(result, data.devices, true)
      : structuredClone(result);
    // В проекции Devices обе даты предзаказа относятся к одной ревизии.
    if (product && typeof product === "object" && "id" in product && "preordertext" in product) {
      const pair = data?.preorder[String(product.id)];
      if (pair) product.preordertext = pair[language === "ru" ? 1 : 0];
    }
    return product;
  }
  if (!data) {
    const fallback = language === "ru" && loadPreview();
    return fallback ? translateSnapshot(result, fallback) : structuredClone(result);
  }
  return baseComponents(translateSnapshot(result, {version:1, common:data[language], byId:{}}));
}

export function localSeoSources() {
  if (!isolated) throw new Error("Снимок доступен только локально");
  const data = loadShop();
  const preview: Preview | undefined = data ? {version:1, common:data.ru, byId:data.devices.byId} : loadPreview();
  return { entries: loadEntries(), preview };
}

function loadEntries() {
  return snapshot ??= JSON.parse(readFileSync(".local/published.json", "utf8")) as Entry[];
}

function find(project: string, query: string, params: Params) {
  return loadEntries().find(e => e.project === project && e.query === query &&
    Object.keys(e.params).length === Object.keys(params).length &&
    Object.keys(params).every(k => params[k] === e.params[k]));
}

function reader(client: SanityClient): Pick<SanityClient, "fetch"> {
  if (publishedRu) {
    const fetchPublished = async (query: string, params: Params = {}, options?: FilteredResponseQueryOptions) => {
      const result = await client.fetch(query, params, options);
      // Только страницы после initLocale. API, фиды и статические параметры
      // не зависят от готовности переводов и получают исходные данные.
      const ru = contentLanguage().locale === "ru";
      const cms = ru ? await loadPublished() : requestCms().reader;
      if (!cms || (!ru && client === devices)) return result;
      return baseComponents(projectCms(cms, {project: client.config().projectId!, query, params, result}));
    };
    return { fetch: fetchPublished as SanityClient["fetch"] };
  }
  if (!isolated) return client;
  const project = client.config().projectId!;
  const fetchLocal = async (query: string, params: Params = {}) => {
    const row = find(project, query, params);
    if (row) return readProjection(row, client === devices);
    // Для двух отсутствующих проекций достаточно сохранённых карточек.
    if (query === ALL_BLOG_POST_SLUGS_QUERY) {
      const posts = find(project, ALL_BLOG_POSTS_QUERY, {})?.result as { slug: string }[];
      return posts.map(({ slug }) => ({ slug }));
    }
    if (query === LANDING_NAV_BY_PREFIX) {
      const previews = find(project, LANDING_PREVIEWS_BY_PREFIX, params);
      if (!previews) return [];
      const cards = readProjection(previews, false) as
        { slug: string; title: string; expiresAt?: string }[];
      return cards.map(({ slug, title, expiresAt }) => ({ slug, label: title, expiresAt }));
    }
    if ("slug" in params || "documentId" in params) return null;
    throw new Error("Запроса нет в локальном снимке. Доступ к Sanity отключён.");
  };
  return { fetch: fetchLocal as SanityClient["fetch"] };
}

export const sanityPcClient = reader(pc);
export const sanityClient = reader(devices);
export const contentClient = reader(content);
