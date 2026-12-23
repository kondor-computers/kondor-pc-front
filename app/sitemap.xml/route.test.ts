import { beforeEach, expect, it, vi } from "vitest";
import { pathsForDocument, tagsForDocument } from "@/lib/sanity/revalidateTargets";
import { GET } from "./route";

const data = vi.hoisted(() => ({
  pk: [] as {slug: string}[],
  catalog: [] as {slug: string}[],
  translated: new Set<string>(),
  landing: vi.fn(),
}));

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/sanity/read", () => ({
  contentClient: { fetch: data.landing },
  preparePublishedCms: async () => ({paired: (path: string) => data.translated.has(path)}),
}));
vi.mock("@/lib/sanity-pc/builds", () => ({getBuildSlugs: async () => data.pk}));
vi.mock("@/lib/sanity/fetchers", () => ({getCatalogItems: async () => data.catalog}));
vi.mock("@/lib/sanity/blogFetchers", () => ({getAllBlogPostSlugs: async () => []}));
vi.mock("@/lib/seo/pairs", () => ({hasLanguagePair: () => false}));

beforeEach(() => {
  data.pk = [];
  data.catalog = [];
  data.translated.clear();
  data.landing.mockReset().mockResolvedValue([]);
});

it.each([["build", "pk"], ["item", "catalog"]] as const)(
  "%s — создание, перевод, смена адреса, отзыв перевода и удаление",
  async (_type, section) => {
    const path = "/" + section + "/example";
    for (const bilingual of [true, false]) {
      for (const slug of ["example", undefined]) {
        const paths = pathsForDocument({_type, slug}, bilingual);
        expect(paths.filter(p => p.path === "/sitemap.xml")).toHaveLength(1);
      }
    }
    data[section].push({slug: "example"});
    const created = await GET();
    expect(created.headers.get("cache-control")).toBe("no-store");
    const xml = await created.text();
    expect(xml).toContain(path + "</loc>");
    expect(xml).not.toContain("/ru" + path);
    data.translated.add(path);
    expect(await (await GET()).text()).toContain("/ru" + path);
    data[section][0].slug = "new-item";
    data.translated.add(path.replace("example", "new-item"));
    const renamed = await (await GET()).text();
    expect(renamed).not.toContain(path);
    expect(renamed).toContain("/ru/" + section + "/new-item");
    data.translated.clear();
    expect(await (await GET()).text()).not.toContain("/ru/" + section + "/new-item");
    data[section] = [];
    expect(await (await GET()).text()).not.toContain("/new-item");
  },
);

it("исключает редиректы и использует тег вебхука для лендингов", async () => {
  data.catalog.push({slug: "kondor-orion"}, {slug: "%2e%2e"});
  const xml = await (await GET()).text();
  expect(xml).not.toContain("kondor-orion");
  expect(xml).not.toContain("%2e");
  const tags = tagsForDocument({_type: "page"});
  expect(data.landing.mock.calls[0][2].next.tags.some((t: string) => tags.includes(t))).toBe(true);
});

it("при сбое источника возвращает 503 без кеширования частичного XML", async () => {
  data.landing.mockRejectedValueOnce(new Error("offline"));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
});
