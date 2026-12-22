// Проверка HTML собранной витрины. Только GET с фиксированным origin без переходов.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = JSON.parse(
  // Для отдельного стенда сравниваем с выгрузкой цен именно этого запуска.
  readFileSync(process.env.KONDOR_SEO_SOURCE || new URL("../.local/published.json", import.meta.url), "utf8"),
);
const offers = new Map();
for (const { result, params } of source) {
  if (result?.[0]?.shortTagline) {
    for (const pc of result) {
      offers.set("/pk/" + pc.slug, {
        price: pc.priceUah,
        availability:
          pc.status === "in_stock"
            ? "InStock"
            : pc.status === "assemble_on_order"
              ? "PreOrder"
              : "OutOfStock",
      });
    }
  } else if (params.slug && result?.price != null && result?.coloropts) {
    offers.set("/catalog/" + params.slug, {
      price:
        typeof result.priceDiscount === "number"
          ? Math.min(result.price, result.priceDiscount)
          : result.price,
      availability: result.outOfStock ? "OutOfStock" : result.preorder ? "PreOrder" : "InStock",
    });
  }
}
const base = "http://127.0.0.1:3042";
const failures = [];
// Next сериализует корневой URL без завершающего слеша.
const absolute = (value) => (value ? new URL(value).href : undefined);
const check = (ok, path, key) => {
  if (!ok) failures.push(path + " " + key);
};

async function get(path) {
  const url = new URL(path, base);
  assert.equal(url.origin, base);
  const response = await fetch(url, { redirect: "manual", headers: { "user-agent": "Googlebot" } });
  const html = await response.text();
  check(response.headers.get("x-robots-tag")?.includes("noindex"), path, "X-Robots-Tag");
  return { html, status: response.status, headers: response.headers };
}

function parse(html) {
  const tags = Array.from(html.matchAll(/<(?:meta|link|html)\s+([^>]*)>/gi), (match) =>
    Object.fromEntries(
      [...match[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, k, v]) => [
        k.toLowerCase(),
        v.replaceAll("&amp;", "&"),
      ]),
    ),
  );
  const meta = (key) => tags.find((t) => t.name === key || t.property === key)?.content;
  const schemas = [
    ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  ].map((m) => JSON.parse(m[1]));
  return { tags, meta, schemas };
}

const robots = await get("/robots.txt");
assert.equal(robots.status, 200);
assert.match(robots.html, /Disallow: \/\s*$/);
const sitemap = await get("/sitemap.xml");
assert.equal(sitemap.status, 200);
const urls = [...sitemap.html.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) =>
  m[1].replaceAll("&amp;", "&"),
);
const map = new Set(urls);
assert.equal(map.size, urls.length);
assert.ok(map.has(base + "/") && map.has(base + "/ru"));
const totals = {};
const pairs = new Map();
const titles = new Set();
const styleguide = await get("/styleguide");
check(parse(styleguide.html).meta("robots")?.includes("noindex"), "/styleguide", "noindex");

async function audit(url) {
  const { pathname: path } = new URL(url);
  const ru = /^\/ru(?:\/|$)/.test(path);
  const uk = path.replace(/^\/ru(?=\/|$)/, "") || "/";
  const other = "/ru" + (uk === "/" ? "" : uk);
  const verify = (ok, key) => check(ok, path, key);
  const { html, status, headers } = await get(url);
  const { tags, meta, schemas } = parse(html);
  verify(status === 200, "HTTP " + status);
  verify(!/(oformlennya|styleguide|rezultat|\?|#)/.test(url), "служебный адрес");
  verify(tags.find((t) => t.lang)?.lang === (ru ? "ru" : "uk"), "lang");
  verify(meta("robots")?.includes("noindex"), "локальный noindex");
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  verify(
    title &&
      meta("description") &&
      meta("og:title") &&
      meta("og:description") &&
      meta("twitter:title") &&
      meta("og:image"),
    "метаданные",
  );
  const titleKey = (ru ? "ru:" : "uk:") + title;
  verify(!titles.has(titleKey), "повтор title");
  titles.add(titleKey);
  verify(/<h1(?:\s|>)/i.test(html), "нет H1");
  const canon = tags.filter((t) => t.rel === "canonical");
  verify(canon.length === 1 && absolute(canon[0].href) === url, "canonical " + canon[0]?.href);
  verify(
    absolute(meta("og:url")) === url && meta("og:locale") === (ru ? "ru_UA" : "uk_UA"),
    "Open Graph",
  );
  const langs = tags.filter((t) => t.hreflang);
  const expected = { "uk-UA": base + uk, "ru-UA": base + other, "x-default": base + uk };
  verify(
    langs.length === 3 &&
      Object.entries(expected).every(
        ([l, u]) => map.has(u) && langs.some((t) => t.hreflang === l && absolute(t.href) === u),
      ),
    "hreflang",
  );
  verify(!headers.get("link")?.includes("hreflang"), "дубль hreflang");
  if (ru) {
    const text = JSON.stringify([
      title,
      meta("description"),
      meta("og:title"),
      meta("og:description"),
      meta("keywords"),
      schemas,
    ]);
    const leftover = text.match(/.{0,22}[іїєґ].{0,26}/i);
    verify(!leftover, "украинский текст " + leftover?.[0]);
  }
  const main = schemas.find((s) => s["@type"] === "Product");
  if (/^\/(pk|catalog)\/./.test(uk)) {
    verify(
      main?.url === url &&
        main?.offers?.url === url &&
        main?.offers?.priceCurrency === "UAH" &&
        Number(main?.offers?.price) > 0 &&
        main?.offers?.availability &&
        meta("og:type") === "product",
      "Product / Offer",
    );
  }
  if (uk.startsWith("/blog/"))
    verify(
      schemas.some((s) => s["@type"] === "BlogPosting" && s.url === url),
      "BlogPosting",
    );
  verify(
    schemas.some((s) => s["@id"] === base + "/#organization"),
    "Organization",
  );
  for (const data of schemas) {
    const type = String(data["@type"]);
    totals[type] = (totals[type] ?? 0) + 1;
    if (data.inLanguage) verify(data.inLanguage === (ru ? "ru-UA" : "uk-UA"), "inLanguage " + type);
    if (type === "WebPage" || type === "CollectionPage") verify(data.url === url, type + " URL");
    const items = data.itemListElement || data.mainEntity?.itemListElement || [];
    for (const item of items) {
      const link = item.item || item.url;
      verify(
        map.has(link) && /^\/ru(?:\/|$)/.test(new URL(link).pathname) === ru,
        type + " " + link,
      );
    }
  }
  if (main) {
    const original = offers.get(uk);
    verify(
      original &&
        original.price === Number(main.offers.price) &&
        "https://schema.org/" + original.availability === main.offers.availability,
      "отличие от карточки",
    );
    for (const text of [title, meta("description"), meta("og:title"), meta("og:description")]) {
      for (const amount of text?.matchAll(/(\d{1,3}(?:[\s\u00a0]?\d{3})+)\s*(?:₴|грн)/g) ?? []) {
        verify(
          Number(amount[1].replace(/\D/g, "")) === Number(main.offers.price),
          "цена в метаданных",
        );
      }
    }
  }
  if (meta("og:image")?.startsWith("http://")) {
    verify(new URL(meta("og:image")).origin === base, "неверный домен изображения");
  }
  const pair = pairs.get(uk) || {};
  pair[ru ? "ru" : "uk"] = {
    title,
    price: main?.offers.price,
    status: main?.offers.availability,
    sku: main?.sku,
  };
  pairs.set(uk, pair);
}
for (const path of offers.keys()) check(map.has(base + path), path, "нет в карте");
const tasks = urls.values();
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (const url of tasks) await audit(url);
  }),
);
for (const [path, { uk, ru }] of pairs) {
  check(
    uk && ru && uk.sku === ru.sku && uk.price === ru.price && uk.status === ru.status,
    path,
    "пара / цены / наличие",
  );
}

for (const locale of ["", "/ru"]) {
  for (const path of [
    "/pk?min=100&sort=price_asc",
    "/catalog?cat=mouse",
    "/blog?page=2",
    "/pidbir/rezultat",
    "/oformlennya",
    "/oformlennya/uspikh",
  ]) {
    const { html, headers, status } = await get(locale + path);
    const { tags, meta } = parse(html);
    check(
      status === 200 && meta("robots")?.includes("noindex") && !tags.some((t) => t.hreflang),
      locale + path,
      "служебная страница",
    );
    if (path.startsWith("/oformlennya"))
      check(headers.get("cache-control")?.includes("no-store"), locale + path, "кеширование");
    if (path.includes("?"))
      check(
        tags.find((t) => t.rel === "canonical")?.href === base + locale + path.split("?")[0],
        locale + path,
        "canonical фильтра",
      );
  }
  const tracked = parse((await get(locale + "/pk?utm_source=local")).html);
  check(
    tracked.tags.find((t) => t.rel === "canonical")?.href === base + locale + "/pk" &&
      tracked.tags.filter((t) => t.hreflang).length === 3,
    locale + "/pk",
    "utm",
  );
  for (const path of ["/no-such-seo-page", "/pk/no-such-seo-pc"]) {
    const page = await get(locale + path);
    check(
      page.status === 404 && !parse(page.html).tags.some((t) => t.hreflang),
      locale + path,
      "404 " + page.status,
    );
  }
}
console.log({ urls: urls.length, pairs: pairs.size, totals, failures: failures.length });
if (failures.length > 0) {
  console.error(failures.slice(0, 20));
  process.exitCode = 1;
}
