import { localePath } from "@/i18n/paths";

/** Заглушки не читают тело заказа, не сохраняют данные и не вызывают интеграции. */
export function localApi(path: string, locale?: string | null) {
  switch (path) {
    case "telegram":
    case "keycrm":
      return Response.json({ ok: true, local: true });
    case "nova-poshta/settlements":
      return Response.json([{ ref: "local-city", name: "Київ", region: "Тест" }]);
    case "nova-poshta/warehouses":
      return Response.json([{ ref: "local-office", number: "1", address: "Тестове відділення" }]);
    case "monopay/invoice":
      return Response.json({ invoiceId: "local", pageUrl: localePath("/oformlennya/uspikh?order=LOCAL&payment=monopay", locale === "ru" ? "ru" : "uk") });
    case "monopay/status":
      return Response.json({ status: "success", local: true });
    case "promo/validate":
      return Response.json({ error: "Промокод не знайдено" }, { status: 404 });
    default:
      return new Response(null, { status: 403 });
  }
}
