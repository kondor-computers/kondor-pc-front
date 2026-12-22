import { connection } from "next/server";
import { localEditor, isolated } from "@/lib/isolation";
import { contentClient, preparePublishedCms } from "@/lib/sanity/read";
import { LANDING_SLUGS_BY_PREFIX } from "@/lib/sanity/landingQueries";
import { getAllBlogPostSlugs } from "@/lib/sanity/blogFetchers";
import { getCatalogItems } from "@/lib/sanity/fetchers";
import { getBuildSlugs } from "@/lib/sanity-pc/builds";
import { hasLanguagePair } from "@/lib/seo/pairs";
import { sitemapXml, type Entry } from "@/lib/seo/discovery";

function landings(prefix: "game-pc" | "promo") {
  return contentClient.fetch<Entry[]>(
    LANDING_SLUGS_BY_PREFIX,
    { prefix },
    {
      next: { tags: ["sitemap", "landings"], revalidate: 3600 },
    },
  );
}

export async function GET() {
  if (localEditor) await connection();
  try {
    const [pk, catalog, articles, games, promo, cms] = await Promise.all([
      getBuildSlugs(),
      getCatalogItems(),
      getAllBlogPostSlugs(),
      landings("game-pc"),
      landings("promo"),
      preparePublishedCms(),
    ]);
    const xml = sitemapXml(
      {
        pk,
        catalog,
        blog: articles.map((slug) => ({ slug })),
        "game-pc": games,
        promo,
      },
      cms?.paired ?? hasLanguagePair,
    );
    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": isolated
          ? "no-store"
          : "public, s-maxage=3600, stale-while-revalidate=3600",
      },
    });
  } catch {
    // При сбое источника не отдаём и не кешируем неполную карту.
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Retry-After": "300" },
    });
  }
}
