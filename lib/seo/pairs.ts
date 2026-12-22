import { isolated, ruEnabled } from "@/lib/isolation";
import { localCms, localSeoSources } from "@/lib/sanity/read";
import { SITE_SEO_CONFIG, type SiteSeoPageId } from "@/lib/sanity/siteSeoConfig";
import { BLOG_PAGE_QUERY, BLOG_POST_BY_SLUG_QUERY } from "@/lib/sanity/blogQueries";
import { LANDING_PAGE_BY_SLUG } from "@/lib/sanity/landingQueries";
import { ITEM_BY_SLUG } from "@/lib/sanity/queries";
import { isActive } from "./routes";

type Source = {
  slug?: string;
  id?: string;
  expiresAt?: string;
  heroTitle?: string;
  shortTagline?: string;
  seoTitle?: string;
  seoDescription?: string;
  seo?: { metaTitle?: string; metaDescription?: string };
};

// Проверка пар для предварительного просмотра. Публикация черновиков запрещена.
// Ключи берём из тех же проекций, которые реально читают страницы витрины.
function previewPairs() {
  const { entries, preview } = localSeoSources();
  const pairs = new Map<string, string | undefined>();
  if (!preview) return pairs;
  const add = (path: string, doc: Source, required: (string | undefined)[] = []) => {
    const texts = [
      doc.seo?.metaTitle || doc.seoTitle,
      doc.seo?.metaDescription || doc.seoDescription,
      ...required,
    ];
    const complete = texts.every((text) => {
      const key = text?.trim();
      if (!key) return false;
      const ru = preview.byId[doc.id ?? ""]?.[key] ?? preview.common[key];
      return !/[а-яіїєґ]/i.test(key) || (!!ru?.trim() && !/[іїєґ]/i.test(ru));
    });
    if (complete) pairs.set(path, doc.expiresAt);
  };
  for (const { query, params, result } of entries) {
    if (!result) continue;
    if (Array.isArray(result)) {
      for (const build of result as Source[]) {
        if (build.slug && build.shortTagline) add("/pk/" + build.slug, build, [build.shortTagline]);
      }
      continue;
    }
    const doc = result as Source;
    const site = SITE_SEO_CONFIG[params.documentId as SiteSeoPageId];
    if (site) add(site.path, doc);
    else if (query === BLOG_PAGE_QUERY) add("/blog", doc);
    else if (doc.slug && query === BLOG_POST_BY_SLUG_QUERY)
      add("/blog/" + doc.slug, doc, [doc.heroTitle]);
    else if (doc.slug && query === ITEM_BY_SLUG) add("/catalog/" + doc.slug, doc);
    else if (doc.slug && query === LANDING_PAGE_BY_SLUG)
      add("/" + params.prefix + "/" + doc.slug, doc);
  }
  return pairs;
}

let localPairs: ReturnType<typeof previewPairs> | undefined;
export function hasLanguagePair(path: string) {
  if (!ruEnabled) return false;
  const cms = localCms();
  if (cms) return cms.paired(path);
  if (!isolated) return false;
  localPairs ??= previewPairs();
  return localPairs.has(path) && isActive(localPairs.get(path));
}
