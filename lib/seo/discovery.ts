import { legacyStorePaths } from "@/i18n/paths";
import { SITE_URL } from "./constants";
import { isActive, pageUrl } from "./routes";
import { SITE_SEO_CONFIG } from "@/lib/sanity/siteSeoConfig";

export interface Entry {
  slug: string;
  expiresAt?: string | null;
}

type Sections = Record<"pk" | "blog" | "catalog" | "game-pc" | "promo", Entry[]>;

export function sitemapXml(
  sections: Sections,
  paired: (path: string) => boolean,
  now = Date.now(),
) {
  const paths = new Set(["/blog"]);
  for (const { path } of Object.values(SITE_SEO_CONFIG)) {
    if (!path.startsWith("/oformlennya") && path !== "/pidbir/rezultat") paths.add(path);
  }
  for (const [prefix, entries] of Object.entries(sections)) {
    for (const { slug, expiresAt } of entries) {
      if (!slug || !isActive(expiresAt, now) || /[\\/?#\s]|^\.{1,2}$/.test(slug)) continue;
      // Известные 308 обрабатываются до маршрута товара, даже если CMS вернёт старый slug.
      const path = "/" + prefix + "/" + slug;
      if (!legacyStorePaths.has(path) && !/%(?:2e|2f|5c)/i.test(slug)) paths.add(path);
    }
  }

  // Даты изменения цены и исходного документа не датируют перевод страницы.
  const urls = [...paths].flatMap((path) =>
    paired(path) ? [pageUrl(path, "uk"), pageUrl(path, "ru")] : [pageUrl(path, "uk")],
  );
  const entries = urls.map((url) => {
    const loc = new URL(url).href
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    return "  <url><loc>" + loc + "</loc></url>";
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
  ].join("\n");
}

export function robotsText(local: boolean) {
  if (local) return "User-agent: *\nDisallow: /\n";
  return "User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: " + SITE_URL + "/sitemap.xml\n";
}
