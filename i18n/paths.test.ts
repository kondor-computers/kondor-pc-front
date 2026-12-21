import { describe, expect, it } from "vitest";
import { localePath, storeHref } from "./paths";
import { localApi } from "@/lib/localApi";

describe("Адреса двух языков", () => {
  it.each(["/", "/pk", "/catalog/mouse?color=white", "/blog/post.v2", "/pidbir/rezultat?games=a&games=b#list",
    "/pk/stellar?ram=32&gpu=rtx#config", "/oformlennya/uspikh?order=LOCAL", "/russia"])("%s", path => {
    const ru = localePath(path, "ru");
    expect(ru).toBe(path === "/" ? "/ru" : "/ru" + path);
    expect(localePath(ru, "ru")).toBe(ru);
    expect(localePath(ru, "uk")).toBe(path);
  });
  it("отличает ссылки магазина от внешних", () => {
    expect(storeHref("https://www.kondorpc.com.ua/ru/pk?a=1#test")).toBe("/pk?a=1#test");
    expect(storeHref("https://kondorpc.com.ua.example.org/")).toBe("https://kondorpc.com.ua.example.org/");
    expect(storeHref("mailto:test@example.org")).toBe("mailto:test@example.org");
    expect(storeHref("#builds")).toBe("#builds");
  });
  it("оставляет возврат оплаты внутри сайта", async () => {
    expect((await localApi("monopay/invoice", "ru").json()).pageUrl).toMatch(/^\/ru\/oformlennya\//);
    expect((await localApi("monopay/invoice", "//example.org").json()).pageUrl).toMatch(/^\/oformlennya\//);
    expect(localePath("//example.org", "uk")).toBe("/");
  });
});
