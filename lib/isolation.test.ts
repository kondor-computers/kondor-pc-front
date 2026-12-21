import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { isolated } from "./isolation";
import { localApi } from "./localApi";
import { sendServerEvent } from "./analytics/serverEvent";

describe("Изоляция магазина по умолчанию", () => {
  it("не отправляет события в браузере", () => {
    expect(isolated).toBe(true);
    const fetch = vi.fn();
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", fetch);
    try {
      sendServerEvent({ event: "purchase", value: 0, items: [], eventId: "test" });
      expect(fetch).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });

  it.each(["keycrm", "telegram", "monopay/invoice", "monopay/status",
    "monopay/pubkey", "monopay/webhook", "analytics/event", "analytics/purchase",
    "nova-poshta/settlements", "nova-poshta/warehouses", "promo/validate", "revalidate",
  ])("перехватывает %s до чтения запроса", (path) => {
    const source = readFileSync("app/api/" + path + "/route.ts", "utf8");
    expect(source).toMatch(/export async function (GET|POST)\(.*\) \{\s*if \(isolated\) return localApi/);
  });

  it("блокирует уведомления о платежах, обновление кеша и аналитику", () => {
    for (const path of ["monopay/webhook", "revalidate", "analytics/event", "unknown"])
      expect(localApi(path).status).toBe(403);
  });
  it("не возвращает адрес банка", async () => {
    expect((await localApi("monopay/invoice").json()).pageUrl).toMatch(/^\/oformlennya\//);
  });
});
