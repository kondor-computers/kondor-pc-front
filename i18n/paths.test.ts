import { describe, expect, it } from "vitest";
import { localePath, storeHref, translationAvailable } from "./paths";
import { faqText } from "./faqLinks";
import { LOCAL_ORIGIN } from "@/lib/seo/origin";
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

describe("Ссылки из CMS в FAQ и статьях", () => {
  it.each([
    ["/game-pc/stalker2", "/game-pc/stalker-2"],
    ["/game-pc/world-of-tanks", "/game-pc/world-tanks"],
    ["/blog/kupyty-pk-dlya-cs2", "/blog/skilky-fps-cs2"],
  ])("переводит %s на актуальный путь в обоих языках", (from, to) => {
    const link = "https://www.kondorpc.com.ua/ru" + from + "/?a=1#test";
    expect(storeHref(from)).toBe(to);
    expect(storeHref(link)).toBe(to + "?a=1#test");
    expect(faqText("(" + link + ").", "ru")).toBe("(" + LOCAL_ORIGIN + "/ru" + to + "?a=1#test).");
    expect(faqText(link, "uk")).toBe(LOCAL_ORIGIN + to + "?a=1#test");
  });

  it("сохраняет категорию, параметры и фрагмент старой ссылки", () => {
    const link = "/ru/catalog/mishi-kondor/?ref=blog&cat=old#items";
    expect(storeHref(link)).toBe("/catalog?cat=mishi&ref=blog#items");
    expect(storeHref("/catalog/igrovi-poverhni")).toBe("/catalog?cat=igrovi-poverhni");
  });

  it("не меняет чужие домены и пути с похожим названием", () => {
    const other = "https://www.kondorpc.com.ua.example.org/game-pc/stalker2";
    expect(faqText(other, "ru")).toBe(other);
    expect(storeHref("/game-pc/stalker20")).toBe("/game-pc/stalker20");
  });

  it("локализует корень сайта и несколько адресов в ответе", () => {
    const host = "https://www.kondorpc.com.ua";
    expect(faqText(host + " и " + host + "/pk?max=40, https://t.me/test", "ru"))
      .toBe(LOCAL_ORIGIN + "/ru и " + LOCAL_ORIGIN + "/ru/pk?max=40, https://t.me/test");
  });
});

it("снимает и возвращает ссылки RU вместе с допуском, включая старые адреса", () => {
  const links = ["/pk/stellar?ram=32#config", "/ru/catalog/orion", "/blog/kupyty-pk-dlya-cs2"];
  const active = ["/pk/stellar", "/catalog/orion", "/blog/skilky-fps-cs2"];
  for (const link of links) {
    expect(translationAvailable([], link)).toBe(false);
    expect(translationAvailable(active, link)).toBe(true);
    expect(translationAvailable(null, link)).toBe(true);
  }
  expect(translationAvailable([], "/oformlennya")).toBe(true);
  expect(translationAvailable([], "/oformlennya-foo")).toBe(false);
});
