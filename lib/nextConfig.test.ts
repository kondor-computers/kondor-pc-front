import { describe, expect, it, vi } from "vitest";

import nextConfig from "../next.config";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

async function headerRules() {
  expect(nextConfig.headers).toBeTypeOf("function");
  return (await nextConfig.headers!()) ?? [];
}

function cacheControlOf(rule: { headers: { key: string; value: string }[] }) {
  return rule.headers.find((h) => h.key.toLowerCase() === "cache-control")?.value;
}

describe("next.config: cache for non-hashed static assets", () => {
  it("favicon.ico and /images/** get a 30-day Cache-Control", async () => {
    const rules = await headerRules();
    for (const source of ["/favicon.ico", "/images/:path*"]) {
      const rule = rules.find((r) => r.source === source);
      expect(rule, `no header rule for ${source}`).toBeDefined();
      const cc = cacheControlOf(rule!);
      expect(cc).toContain(`max-age=${THIRTY_DAYS}`);
      expect(cc).toContain("public");
      expect(cc).not.toContain("immutable"); // URLs are not content-hashed
    }
  });

  it("кеширует только статику и запрещает хранить оформление заказа на обоих языках", async () => {
    const rules = await headerRules();
    const withCacheControl = rules.filter((r) => cacheControlOf(r) !== undefined);
    const checkout = withCacheControl.find(r => r.source === "/:locale(ru)?/oformlennya/:path*");
    expect(checkout && cacheControlOf(checkout)).toBe("private, no-store");
    expect(withCacheControl.filter(r => r !== checkout).map((r) => r.source).sort()).toEqual(
      ["/favicon.ico", "/images/:path*"].sort(),
    );
  });

  it("optimized images (/_next/image) are cached for the same 30 days", () => {
    expect(nextConfig.images?.minimumCacheTTL).toBe(THIRTY_DAYS);
  });

  it("isolates local browsers from external integrations and indexing", async () => {
    const all = (await headerRules()).find(r => r.source === "/:path*");
    expect(all?.headers.find(h => h.key === "Content-Security-Policy")?.value).toContain("connect-src 'self'");
    expect(all?.headers.find(h => h.key === "X-Robots-Tag")?.value).toContain("noindex");
    expect(all?.headers.some(h => h.key === "Link")).toBe(false);
  });

  it("keeps the existing production Link preconnect header on every path", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("KONDOR_LOCAL_ONLY", "false");
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.kondorpc.com.ua");
    vi.resetModules();
    const config = await import("../next.config").finally(() => vi.unstubAllEnvs());
    const rules = (await config.default.headers!()) ?? [];
    const all = rules.find((r) => r.source === "/:path*");
    expect(all?.headers.some((h) => h.key === "Link" && h.value.includes("cdn.sanity.io"))).toBe(
      true,
    );
  });
});
