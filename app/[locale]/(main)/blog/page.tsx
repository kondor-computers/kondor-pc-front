import { technicalQuery } from "@/lib/seo/routes";
import { getTranslations } from "next-intl/server";
import { initLocale, type LocaleParams } from "@/i18n/page";
import type { Metadata } from "next";
import BlogHero from "@/components/blog/BlogHero";
import BlogList from "@/components/blog/BlogList";
import BlogBreadcrumbs from "@/components/blog/BlogBreadcrumbs";
import { getAllBlogPosts, getBlogPageSeo } from "@/lib/sanity/blogFetchers";
import { SchemaJsonFromSeo } from "@/components/seo/SchemaJsonFromUrl";
import { SeoContentBlock } from "@/components/seo/SeoContentBlock";
import { buildPageMetadata } from "@/lib/sanity/pageSeo";
import { JsonLd, collectionJsonLd, breadcrumbJsonLd } from "@/lib/seo";

export const revalidate = 86400; // 24h fallback; see lib/sanity/revalidate.ts

export async function generateMetadata({
  params: localeParams,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<Record<string, string | undefined>>;
}): Promise<Metadata> {
  await initLocale(localeParams);
  const params = await searchParams;

  const pageData = await getBlogPageSeo().catch(() => null);
  return buildPageMetadata({ seo: pageData?.seo, path: "/blog", exclude: technicalQuery(params) });
}

export default async function BlogPage({
  params: localeParams,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await initLocale(localeParams);
  const ui = await getTranslations("ui");
  const crumbs = [
    { label: ui("home"), href: "/" },
    { label: ui("blog"), href: "/blog" },
  ];
  const [params, blogPosts, pageData] = await Promise.all([
    searchParams,
    getAllBlogPosts(),
    getBlogPageSeo().catch(() => null),
  ]);

  const pageParam = Number.parseInt(params.page ?? "1", 10);
  const currentPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

  return (
    <>
      <SchemaJsonFromSeo
        seo={pageData?.seo ?? null}
        excludeTypes={["BreadcrumbList", "CollectionPage"]}
      />
      <JsonLd
        data={breadcrumbJsonLd(crumbs.map((c) => ({ name: c.label, url: c.href })))}
      />
      {!technicalQuery(params) && <JsonLd data={collectionJsonLd("/blog", ui("blog"))} />}
      <BlogBreadcrumbs crumbs={crumbs} />
      <BlogHero />
      <BlogList blogPosts={blogPosts} currentPage={currentPage} />
      <SeoContentBlock seo={pageData?.seo ?? null} scopeKey="blog" />
    </>
  );
}
