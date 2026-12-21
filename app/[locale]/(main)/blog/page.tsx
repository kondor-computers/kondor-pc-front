import { getTranslations } from "next-intl/server";
import { draftMetadata, initLocale, type LocaleParams } from "@/i18n/page";
import type { Metadata } from "next";
import BlogHero from "@/components/blog/BlogHero";
import BlogList from "@/components/blog/BlogList";
import BlogBreadcrumbs from "@/components/blog/BlogBreadcrumbs";
import { getAllBlogPosts, getBlogPageSeo } from "@/lib/sanity/blogFetchers";
import { SchemaJsonFromSeo } from "@/components/seo/SchemaJsonFromUrl";
import { SeoContentBlock } from "@/components/seo/SeoContentBlock";
import { buildPageMetadata } from "@/lib/sanity/pageSeo";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo";

export const revalidate = 86400; // 24h fallback; see lib/sanity/revalidate.ts

export async function generateMetadata({
  params: localeParams,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<Record<string, string | undefined>>;
}): Promise<Metadata> {
  if ((await initLocale(localeParams)) === "ru") return draftMetadata;
  const params = await searchParams;
  const pageParam = Number.parseInt(params.page ?? "1", 10);
  const isPaginatedPage = Number.isFinite(pageParam) && pageParam > 1;

  const pageData = await getBlogPageSeo().catch(() => null);
  const metadata = buildPageMetadata({ seo: pageData?.seo ?? null, path: "/blog" });
  if (!isPaginatedPage) return metadata;

  return {
    ...metadata,
    robots: {
      index: false,
      follow: true,
      googleBot: {
        index: false,
        follow: true,
      },
    },
  };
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
        excludeTypes={["BreadcrumbList"]}
      />
      <JsonLd
        data={breadcrumbJsonLd(crumbs.map((c) => ({ name: c.label, url: c.href })))}
      />
      <BlogBreadcrumbs crumbs={crumbs} />
      <BlogHero />
      <BlogList blogPosts={blogPosts} currentPage={currentPage} />
      <SeoContentBlock seo={pageData?.seo ?? null} scopeKey="blog" />
    </>
  );
}
