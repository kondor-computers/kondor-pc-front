"use client";

import { useDeviceLabels } from "@/lib/sanity/DeviceLabels";
import { catalogLabel } from "@/i18n/catalogLabels";
import type { UiTranslator } from "@/i18n/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createLanguageDraft } from "@/i18n/useLanguageDraft";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TechButton } from "@/components/shared/TechButton";
import { SanityImage } from "@/components/shared/SanityImage";
import { ChassisArt } from "@/components/brand/ChassisArt";
import { SKU_ACCENTS } from "@/lib/sku-accents";
import { getCartItemTelegramDetailLines } from "@/lib/cart/formatItemSpecification";
import {
  useCartStore,
  lineKey as cartLineKey,
  type CartItem,
} from "@/lib/cartStore";
import { buildMonopayBasket } from "@/lib/monopay/basket";
import { CHECKOUT_CONTACTS_ONLY } from "@/lib/checkout/mode";
import { toAnalyticsItem, trackSubmitOrder } from "@/lib/analytics/ecommerce";
import { sendServerEvent } from "@/lib/analytics/serverEvent";
import {
  buildKeyCrmOrderPayload,
  sendOrderToKeyCrm,
} from "@/lib/keycrm/client";
import { sendTelegramMessage } from "@/lib/telegram/client";
import { TG } from "@/lib/telegram/icons";
import {
  orderSchema,
  type OrderFormValues,
  type DeliveryMethod,
  type PaymentMethod,
} from "@/lib/validations/order";
import { formatPrice, formatInstallment } from "@/lib/format";
import type { PromoApplication } from "@/lib/promoCode";
import { normalizePromoCodeInput } from "@/lib/promoCode";
import type { NpBranch, NpCity } from "@/lib/nova-poshta/types";
import { cn } from "@/lib/utils";
import {
  Truck,
  Package,
  MapPin,
  CreditCard,
  Wallet,
  Building2,
  Bitcoin,
  Banknote,
  Tag,
  X,
} from "lucide-react";

const DELIVERY_OPTIONS: {
  value: DeliveryMethod;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  note: string;
}[] = [
  {
    value: "np_branch",
    icon: Package,
    title: "Нова Пошта — відділення",
    note: "300–500 ₴ · 1–3 дні",
  },
  {
    value: "np_courier",
    icon: Truck,
    title: "Нова Пошта — кур'єр",
    note: "300–500 ₴ · 1–2 дні",
  },
  {
    value: "self_pickup",
    icon: MapPin,
    title: "Самовивіз з шоуруму",
    note: "Безкоштовно · за попереднім записом",
  },
];

const PAYMENT_OPTIONS: {
  value: PaymentMethod;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  note?: string;
  group?: "main" | "other";
  /** false — не показувати в UI (логіка та типи лишаються). */
  visible?: boolean;
}[] = [
  {
    value: "monopay",
    icon: CreditCard,
    title: "Карта (MonoPay)",
    note: "Комісія сервісу 1.3%",
    group: "main",
  },
  {
    value: "cod",
    icon: Package,
    title: "Оплата при отриманні на НП",
    note: "Комісія НП: 2% + 20 ₴",
    group: "main",
  },
  {
    value: "installment",
    icon: Wallet,
    title: "Розстрочка",
    note: "ПриватБанк, Monobank, ПУМБ чи А-Банк",
    group: "main",
  },
  {
    value: "monobank_parts",
    icon: Wallet,
    title: "Частинами Monobank",
    note: "3 платежі без комісії",
    group: "main",
    visible: false,
  },
  {
    value: "privat_parts",
    icon: Wallet,
    title: "Частинами ПриватБанк",
    note: "до 9 платежів",
    group: "main",
    visible: false,
  },
  {
    value: "pumb_parts",
    icon: Wallet,
    title: "Частинами ПУМБ",
    note: "до 12 місяців",
    group: "main",
    visible: false,
  },
  {
    value: "iban_individual",
    icon: Banknote,
    title: "Безготівковий (IBAN)",
    note: "Менеджер надішле рахунок",
    group: "other",
  },
  {
    value: "iban_business",
    icon: Building2,
    title: "Для ФОП / ЮО",
    note: "Рахунок, договір, УПД",
    group: "other",
  },
  {
    value: "crypto",
    icon: Bitcoin,
    title: "Криптовалюта",
    note: "USDT / BTC / ETH",
    group: "other",
  },
];

function visiblePaymentOptions(group: "main" | "other") {
  return PAYMENT_OPTIONS.filter(
    (o) => o.group === group && o.visible !== false,
  );
}

function deliverySummaryLabel(ui: UiTranslator, method: DeliveryMethod): string {
  if (method === "self_pickup") return ui("free");
  return "300–500 ₴";
}

function optionTitle<T extends { value: string; title: string }>(
  items: readonly T[],
  value: string,
) {
  return items.find((item) => item.value === value)?.title ?? value;
}

function formatDeliveryDetails(values: OrderFormValues): string {
  if (values.deliveryMethod === "self_pickup") return "";

  const parts: string[] = [];
  if (values.deliveryCity?.trim()) {
    parts.push(`${TG.location} <b>Місто:</b> ${values.deliveryCity.trim()}`);
  }
  if (
    values.deliveryMethod === "np_branch" &&
    values.deliveryBranchNumber?.trim()
  ) {
    parts.push(
      `${TG.location} <b>Відділення:</b> №${values.deliveryBranchNumber.trim()}`,
    );
  }
  if (
    values.deliveryMethod === "np_courier" &&
    values.deliveryAddress?.trim()
  ) {
    parts.push(
      `${TG.location} <b>Адреса:</b> ${values.deliveryAddress.trim()}`,
    );
  }

  return parts.length ? `${parts.join("\n")}\n` : "";
}

function formatCartItemsForTelegram(items: CartItem[]): string {
  return items
    .map((item, index) => {
      const lines = [
        `${index + 1}. <b>${item.name}</b> × ${item.quantity} — ${formatPrice(item.unitPriceUah * item.quantity)}`,
      ];

      getCartItemTelegramDetailLines(item).forEach((line) => {
        lines.push(`   ${line}`);
      });

      return lines.join("\n");
    })
    .join("\n");
}

function formatPromoForTelegram(application: PromoApplication): string {
  const lines = [
    `\n🎟 <b>Промокод:</b> ${application.promo.code}`,
    `   Знижка: −${formatPrice(application.discountUah)}`,
  ];
  if (application.pcDiscountUah > 0) {
    lines.push(`   · ПК: −${formatPrice(application.pcDiscountUah)}`);
  }
  if (application.accessoriesDiscountUah > 0) {
    lines.push(
      `   · Аксесуари: −${formatPrice(application.accessoriesDiscountUah)}`,
    );
  }
  return `${lines.join("\n")}\n`;
}

const useCheckoutDraft = createLanguageDraft<{
  values: OrderFormValues; promoInput: string; appliedCode: string | null;
  cityQuery: string; branchQuery: string;
}>();

export function CheckoutView() {
  const ui = useTranslations("ui");
  // В уведомлениях сохраняются исходные подписи.
  const optionLabels: Record<string, string> = {
    "Нова Пошта — відділення": ui("branch"),
    "300–500 ₴ · 1–3 дні": ui("branchTime"),
    "Нова Пошта — кур'єр": ui("courier"),
    "300–500 ₴ · 1–2 дні": ui("courierTime"),
    "Самовивіз з шоуруму": ui("pickupShowroom"),
    "Безкоштовно · за попереднім записом": ui("pickupNote"),
    "Карта (MonoPay)": ui("card"),
    "Комісія сервісу 1.3%": ui("cardFee"),
    "Оплата при отриманні на НП": ui("cod"),
    "Комісія НП: 2% + 20 ₴": ui("codFee"),
    "Розстрочка": ui("installments"),
    "ПриватБанк, Monobank, ПУМБ чи А-Банк": ui("banks"),
    "Частинами Monobank": ui("monoParts"),
    "3 платежі без комісії": ui("threePayments"),
    "Частинами ПриватБанк": ui("privatParts"),
    "до 9 платежів": ui("ninePayments"),
    "Частинами ПУМБ": ui("pumbParts"),
    "до 12 місяців": ui("months12"),
    "Безготівковий (IBAN)": ui("cashless"),
    "Менеджер надішле рахунок": ui("sendInvoice"),
    "Для ФОП / ЮО": ui("business"),
    "Рахунок, договір, УПД": ui("businessDocs"),
  };
  const cartHydrated = useCartStore((s) => s.hydrated);
  const { items: cartItems, totalUah, clear } = useCartStore();
  const router = useRouter();
  const locale = useLocale();
  const deviceLabels = useDeviceLabels();
  const searchParams = useSearchParams();
  const cartTotal = totalUah();

  const [promoInput, setPromoInput] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [appliedPromo, setAppliedPromo] = useState<PromoApplication | null>(
    null,
  );
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const autoAppliedRef = useRef(false);

  const discountUah = appliedPromo?.discountUah ?? 0;
  const orderTotalUah = appliedPromo?.totalUah ?? cartTotal;
  const monopayTotalUah = Math.round(orderTotalUah * 1.013);

  const applyPromoCode = useCallback(
    async (rawCode: string, opts?: { silent?: boolean }) => {
      const code = normalizePromoCodeInput(rawCode);
      if (!code) {
        if (!opts?.silent) setPromoError(ui("enterPromo"));
        setAppliedPromo(null);
        return null;
      }

      if (!opts?.silent) {
        setPromoLoading(true);
        setPromoError(null);
      }

      try {
        const res = await fetch("/api/promo/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            items: cartItems.map((item) => ({
              itemType: item.itemType,
              unitPriceUah: item.unitPriceUah,
              quantity: item.quantity,
            })),
          }),
        });
        const data = (await res.json()) as {
          application?: PromoApplication;
          error?: string;
        };

        if (!res.ok || !data.application) {
          if (!opts?.silent) {
            const messages: Record<string, string> = {
              "Введіть промокод": ui("enterPromo"),
              "Кошик порожній": ui("emptyCart"),
              "Промокод не знайдено": ui("promoMissing"),
              "Промокод ще не активний": ui("promoNotStarted"),
              "Промокод більше не діє": ui("codeExpired"),
              "Не вдалося перевірити промокод": ui("promoFailure"),
            };
            setPromoError(messages[data.error ?? ""] ?? ui("invalidPromo"));
          }
          setAppliedPromo(null);
          setAppliedCode(null);
          return null;
        }

        setAppliedPromo(data.application);
        setAppliedCode(data.application.promo.code);
        setPromoInput(data.application.promo.code);
        if (!opts?.silent) setPromoError(null);
        return data.application;
      } catch {
        if (!opts?.silent) {
          setPromoError(ui("promoFailure"));
        }
        setAppliedPromo(null);
        setAppliedCode(null);
        return null;
      } finally {
        if (!opts?.silent) setPromoLoading(false);
      }
    },
    [cartItems, ui],
  );

  useEffect(() => {
    if (!appliedCode) return;
    void applyPromoCode(appliedCode, { silent: true });
  }, [cartItems, appliedCode, applyPromoCode]);

  useEffect(() => {
    const fromUrl = searchParams.get("promo");
    if (
      !cartHydrated ||
      !fromUrl ||
      autoAppliedRef.current ||
      cartItems.length === 0
    ) {
      return;
    }
    autoAppliedRef.current = true;
    setPromoInput(fromUrl.toUpperCase());
    void applyPromoCode(fromUrl);
  }, [cartHydrated, cartItems.length, searchParams, applyPromoCode]);

  const [cityQuery, setCityQuery] = useState("");
  const [cityOpen, setCityOpen] = useState(false);
  const [cityOptions, setCityOptions] = useState<NpCity[]>([]);
  const [cityLoading, setCityLoading] = useState(false);
  const [branches, setBranches] = useState<NpBranch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [branchQuery, setBranchQuery] = useState("");
  const [branchOpen, setBranchOpen] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  const {
    register,
    getValues,
    reset,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema(ui)),
    mode: "onBlur",
    defaultValues: {
      customerPhone: "+380",
      deliveryMethod: "np_branch",
      paymentMethod: "monopay",
      // Режим «тільки контакти»: чекбокса немає, згода — текстом біля кнопки.
      consent: CHECKOUT_CONTACTS_ONLY || undefined,
    },
  });

  const deliveryMethod = watch("deliveryMethod");
  const paymentMethod = watch("paymentMethod");
  const cityRef = watch("deliveryCityRef");

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 1) {
      setCityOptions([]);
      setCityLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setCityLoading(true);
      try {
        const res = await fetch(
          `/api/nova-poshta/settlements?q=${encodeURIComponent(q)}&limit=10`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error("settlements failed");
        const data = (await res.json()) as NpCity[];
        setCityOptions(Array.isArray(data) ? data : []);
      } catch {
        if (!controller.signal.aborted) setCityOptions([]);
      } finally {
        if (!controller.signal.aborted) setCityLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cityQuery]);

  useEffect(() => {
    if (!cityRef) {
      setBranches([]);
      setBranchesLoading(false);
      return;
    }

    const controller = new AbortController();
    (async () => {
      setBranchesLoading(true);
      try {
        const res = await fetch(
          `/api/nova-poshta/warehouses?cityRef=${encodeURIComponent(cityRef)}`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error("warehouses failed");
        const data = (await res.json()) as NpBranch[];
        setBranches(Array.isArray(data) ? data : []);
      } catch {
        if (!controller.signal.aborted) setBranches([]);
      } finally {
        if (!controller.signal.aborted) setBranchesLoading(false);
      }
    })();

    return () => controller.abort();
  }, [cityRef]);

  useEffect(() => {
    setBranchQuery("");
    setBranchOpen(false);
  }, [cityRef]);

  useCheckoutDraft(
    () => ({ values: getValues(), promoInput, appliedCode, cityQuery, branchQuery }),
    draft => {
      reset(draft.values);
      setCityQuery(draft.cityQuery);
      setBranchQuery(draft.branchQuery);
      setPromoInput(draft.promoInput);
      setAppliedCode(draft.appliedCode);
    },
  );

  const filteredBranches = useMemo(() => {
    const q = branchQuery.trim().toLowerCase();
    if (!cityRef || branchesLoading || q.length < 1) return [];

    const digits = q.replace(/\D/g, "");
    return branches
      .filter((br) => {
        if (digits && br.number === digits) return true;
        if (br.number.toLowerCase().includes(q)) return true;
        if (br.address.toLowerCase().includes(q)) return true;
        return false;
      })
      .slice(0, 15);
  }, [branchQuery, branches, branchesLoading, cityRef]);

  const codDisabled = deliveryMethod === "self_pickup";

  useEffect(() => {
    if (paymentMethod === "cod" && codDisabled) {
      setValue("paymentMethod", "monopay");
      return;
    }
    const isHidden = PAYMENT_OPTIONS.some(
      (o) => o.value === paymentMethod && o.visible === false,
    );
    if (isHidden) {
      setValue("paymentMethod", "monopay");
    }
  }, [codDisabled, paymentMethod, setValue]);

  async function onSubmit(values: OrderFormValues) {
    setSubmitError(false);

    let promoForOrder = appliedPromo;
    if (promoInput.trim()) {
      promoForOrder = await applyPromoCode(promoInput);
      if (promoInput.trim() && !promoForOrder) {
        return;
      }
    }

    const payableTotal = promoForOrder?.totalUah ?? cartTotal;
    const promoDiscount = promoForOrder?.discountUah ?? 0;

    const orderDate = new Date();
    const orderNumber = `UA-${orderDate.toISOString().slice(2, 10).replace(/-/g, "")}-${String(Math.floor(Math.random() * 9000 + 1000))}`;

    const [firstName, ...restName] = values.customerName.trim().split(/\s+/);
    const reportOrder = () => {
      const items = cartItems.map(toAnalyticsItem);
      trackSubmitOrder({
        order_number: orderNumber,
        value: payableTotal,
        items,
        user_data: {
          phone: values.customerPhone.trim(),
          first_name: firstName,
          last_name: restName.join(" "),
          city: values.deliveryCity?.trim() ?? "",
        },
      });
      sendServerEvent({
        event: "purchase",
        eventId: orderNumber,
        value: payableTotal,
        items,
        phone: values.customerPhone.trim(),
      });
    };

    const text =
      (CHECKOUT_CONTACTS_ONLY
        ? `${TG.form} <b>Нова заявка (без оплати)</b>\n`
        : `${TG.form} <b>Нове замовлення</b>\n`) +
      `${TG.number} <b>Номер:</b> ${orderNumber}\n\n` +
      `${TG.name} <b>Ім'я:</b> ${values.customerName.trim()}\n` +
      `${TG.phone} <b>Телефон:</b> ${values.customerPhone.trim()}\n` +
      `${TG.telegram} <b>Telegram:</b> ${values.customerTelegram.trim()}\n\n` +
      (CHECKOUT_CONTACTS_ONLY
        ? `${TG.delivery} <b>Доставка та оплата:</b> узгодити з клієнтом\n`
        : `${TG.delivery} <b>Доставка:</b> ${optionTitle(DELIVERY_OPTIONS, values.deliveryMethod)}\n` +
          formatDeliveryDetails(values) +
          `${TG.payment} <b>Оплата:</b> ${optionTitle(PAYMENT_OPTIONS, values.paymentMethod)}\n`) +
      (values.customerComment?.trim()
        ? `${TG.message} <b>Коментар:</b> ${values.customerComment.trim()}\n`
        : "") +
      `\n${TG.cart} <b>Товари:</b>\n` +
      formatCartItemsForTelegram(cartItems) +
      (promoForOrder ? formatPromoForTelegram(promoForOrder) : "") +
      `\n${TG.total} <b>Сума:</b> ${formatPrice(cartTotal)}` +
      (promoDiscount > 0
        ? `\n${TG.total} <b>Знижка:</b> −${formatPrice(promoDiscount)}`
        : "") +
      `\n${TG.total} <b>До сплати:</b> ${formatPrice(payableTotal)}` +
      (!CHECKOUT_CONTACTS_ONLY && values.paymentMethod === "monopay"
        ? `\n${TG.total} <b>До сплати (з комісією):</b> ${formatPrice(Math.round(payableTotal * 1.013))}`
        : "");

    try {
      if (!CHECKOUT_CONTACTS_ONLY && values.paymentMethod === "monopay") {
        const payTotalUah = Math.round(payableTotal * 1.013);
        const commissionUah = payTotalUah - payableTotal;
        const invoiceRes = await fetch("/api/monopay/invoice?locale=" + locale, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: payTotalUah * 100,
            orderNumber,
            orderValueUah: payableTotal,
            basketOrder: buildMonopayBasket(cartItems, {
              discount:
                promoDiscount > 0
                  ? {
                      amountUah: promoDiscount,
                      label: `Знижка (${promoForOrder!.promo.code})`,
                      code: "promo-discount",
                    }
                  : undefined,
              commissionUah,
            }),
          }),
        });

        const invoiceData = (await invoiceRes.json()) as {
          pageUrl?: string;
          invoiceId?: string;
          error?: unknown;
        };

        if (!invoiceRes.ok || !invoiceData.pageUrl) {
          console.error("[checkout/monopay]", invoiceData.error);
          throw new Error("invoice failed");
        }

        await sendTelegramMessage(text);

        const keyCrmPayload = buildKeyCrmOrderPayload({
          orderNumber,
          orderDate,
          values,
          cartItems,
          promoForOrder,
          payableTotal,
        });
        try {
          await sendOrderToKeyCrm(keyCrmPayload);
        } catch (error) {
          console.error("[checkout/keycrm]", error);
        }

        reportOrder();

        clear();
        window.location.href = invoiceData.pageUrl;
        return;
      }

      await sendTelegramMessage(text);

      const keyCrmPayload = buildKeyCrmOrderPayload({
        orderNumber,
        orderDate,
        values,
        cartItems,
        promoForOrder,
        payableTotal,
      });
      try {
        await sendOrderToKeyCrm(keyCrmPayload);
      } catch (error) {
        console.error("[checkout/keycrm]", error);
      }

      reportOrder();

      clear();
      router.push(
        `/oformlennya/uspikh?order=${encodeURIComponent(orderNumber)}&payment=${values.paymentMethod}&value=${payableTotal}`,
      );
    } catch {
      setSubmitError(true);
    }
  }

  if (!cartHydrated) {
    return (
      <div
        className="grid gap-8 md:grid-cols-[1fr_340px]"
        aria-busy="true"
        aria-label={ui("checkoutLoading")}
      >
        <div className="space-y-10">
          <div className="h-48 animate-pulse rounded-lg bg-muted/20" />
          <div className="h-64 animate-pulse rounded-lg bg-muted/20" />
          <div className="h-72 animate-pulse rounded-lg bg-muted/20" />
        </div>
        <div className="h-80 animate-pulse rounded-lg bg-muted/20" />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-10 text-center">
        <div className="font-display text-xl font-bold">{ui("emptyCart")}</div>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {ui("addBuild")}
        </p>
        <Link
          href="/pk"
          className={cn(buttonVariants({ variant: "default" }), "mt-6")}
        >
          {ui("toCatalog")}
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="grid gap-8 md:grid-cols-[1fr_340px]"
    >
      <div className="space-y-10">
        {/* 1 · CONTACT */}
        <section className="rounded-lg border border-border bg-surface p-6">
          <SectionNumber n="1" title={ui("yourContacts")} />
          <div className="mt-5 space-y-4">
            <Field
              label={ui("fullName")}
              error={errors.customerName?.message}
            >
              <Input
                placeholder={ui("sampleName")}
                {...register("customerName")}
              />
            </Field>
            <Field
              label={ui("phone")}
              hint={ui("confirmCall")}
              error={errors.customerPhone?.message}
            >
              <Input
                placeholder="+380 95 000 00 00"
                {...register("customerPhone")}
              />
            </Field>
            <Field
              label="Telegram"
              hint={ui("tracking")}
              error={errors.customerTelegram?.message}
            >
              <Input
                placeholder={ui("handle")}
                autoComplete="username"
                {...register("customerTelegram")}
              />
            </Field>
          </div>
        </section>

        {/* 2 · DELIVERY + 3 · PAYMENT — сховані в режимі «тільки контакти»
            (lib/checkout/mode.ts). */}
        {!CHECKOUT_CONTACTS_ONLY && (
          <>
            {/* 2 · DELIVERY */}
            <section className="rounded-lg border border-border bg-surface p-6">
              <SectionNumber n="2" title={ui("delivery")} />
              <div className="mt-5 space-y-3">
                {DELIVERY_OPTIONS.map((opt) => {
                  const active = deliveryMethod === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-md border p-4 transition",
                        active
                          ? "border-foreground bg-surface-elevated"
                          : "border-border hover:border-white/20",
                      )}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        className="sr-only"
                        {...register("deliveryMethod")}
                      />
                      <div
                        className={cn(
                          "mt-0.5 flex size-5 items-center justify-center rounded-full border-2 transition",
                          active
                            ? "border-foreground"
                            : "border-muted-foreground/40",
                        )}
                      >
                        {active && (
                          <div className="size-2 rounded-full bg-foreground" />
                        )}
                      </div>
                      <opt.icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{optionLabels[opt.title] ?? opt.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {optionLabels[opt.note] ?? opt.note}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Cascading fields */}
              {deliveryMethod !== "self_pickup" && (
                <div className="mt-5 space-y-4">
                  <Field label={ui("city")} error={errors.deliveryCity?.message}>
                    <div className="relative">
                      <Input
                        placeholder={ui("cityHint")}
                        value={cityQuery}
                        onChange={(e) => {
                          setCityQuery(e.target.value);
                          setCityOpen(true);
                          setValue("deliveryCity", e.target.value);
                          setValue("deliveryCityRef", "");
                          setValue("deliveryBranchNumber", "");
                          setBranchQuery("");
                        }}
                        onFocus={() => setCityOpen(true)}
                        onBlur={() => setTimeout(() => setCityOpen(false), 150)}
                        autoComplete="off"
                      />
                      {cityOpen && cityLoading && (
                        <p className="absolute left-0 right-0 top-full z-10 mt-1 rounded-md border border-border bg-popover px-3 py-2 text-xs text-muted-foreground shadow-lg">
                          {ui("citySearch")}
                        </p>
                      )}
                      {cityOpen &&
                        !cityLoading &&
                        cityQuery.trim().length > 0 &&
                        cityOptions.length === 0 && (
                          <p className="absolute left-0 right-0 top-full z-10 mt-1 rounded-md border border-border bg-popover px-3 py-2 text-xs text-muted-foreground shadow-lg">
                            {ui("nothing")}
                          </p>
                        )}
                      {cityOpen && !cityLoading && cityOptions.length > 0 && (
                        <ul className="absolute left-0 right-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-md border border-border bg-popover shadow-lg">
                          {cityOptions.map((c) => (
                            <li key={c.ref}>
                              <button
                                type="button"
                                className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  setCityQuery(c.name);
                                  setCityOpen(false);
                                  setValue("deliveryCity", c.name, {
                                    shouldValidate: true,
                                  });
                                  setValue("deliveryCityRef", c.ref);
                                  setValue("deliveryBranchNumber", "");
                                  setBranchQuery("");
                                }}
                              >
                                <span className="font-medium">{c.name}</span>
                                <span className="ml-2 text-xs text-muted-foreground">
                                  {c.region}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </Field>

                  {deliveryMethod === "np_branch" && (
                    <Field
                      label={ui("postOffice")}
                      error={errors.deliveryBranchNumber?.message}
                    >
                      <input
                        type="hidden"
                        {...register("deliveryBranchNumber")}
                      />
                      <div className="relative">
                        <Input
                          placeholder={
                            cityRef
                              ? ui("postOfficeHint")
                              : ui("chooseCityFirst")
                          }
                          value={branchQuery}
                          disabled={!cityRef || branchesLoading}
                          onChange={(e) => {
                            setBranchQuery(e.target.value);
                            setBranchOpen(true);
                            setValue("deliveryBranchNumber", "");
                          }}
                          onFocus={() => {
                            if (cityRef && !branchesLoading)
                              setBranchOpen(true);
                          }}
                          onBlur={() =>
                            setTimeout(() => setBranchOpen(false), 150)
                          }
                          autoComplete="off"
                        />
                        {branchOpen && branchesLoading && (
                          <p className="absolute left-0 right-0 top-full z-10 mt-1 rounded-md border border-border bg-popover px-3 py-2 text-xs text-muted-foreground shadow-lg">
                            {ui("branchLoading")}
                          </p>
                        )}
                        {branchOpen &&
                          !branchesLoading &&
                          cityRef &&
                          branchQuery.trim().length > 0 &&
                          filteredBranches.length === 0 && (
                            <p className="absolute left-0 right-0 top-full z-10 mt-1 rounded-md border border-border bg-popover px-3 py-2 text-xs text-muted-foreground shadow-lg">
                              {ui("nothing")}
                            </p>
                          )}
                        {branchOpen &&
                          !branchesLoading &&
                          filteredBranches.length > 0 && (
                            <ul className="absolute left-0 right-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-md border border-border bg-popover shadow-lg">
                              {filteredBranches.map((br) => (
                                <li key={br.ref}>
                                  <button
                                    type="button"
                                    className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => {
                                      setBranchQuery(br.address);
                                      setBranchOpen(false);
                                      setValue(
                                        "deliveryBranchNumber",
                                        br.number,
                                        {
                                          shouldValidate: true,
                                        },
                                      );
                                    }}
                                  >
                                    {br.address}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                      </div>
                    </Field>
                  )}

                  {deliveryMethod === "np_courier" && (
                    <Field
                      label={ui("address")}
                      error={errors.deliveryAddress?.message}
                    >
                      <Input
                        placeholder={ui("street")}
                        {...register("deliveryAddress")}
                      />
                    </Field>
                  )}
                </div>
              )}
            </section>

            {/* 3 · PAYMENT */}
            <section className="rounded-lg border border-border bg-surface p-6">
              <SectionNumber n="3" title={ui("paymentMethod")} />
              <div className="mt-5 space-y-3">
                {visiblePaymentOptions("main").map((opt) => {
                  const active = paymentMethod === opt.value;
                  const disabled = opt.value === "cod" && codDisabled;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-md border p-4 transition",
                        active
                          ? "border-foreground bg-surface-elevated"
                          : "border-border hover:border-white/20",
                        disabled && "cursor-not-allowed opacity-50",
                      )}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        disabled={disabled}
                        className="sr-only"
                        {...register("paymentMethod")}
                      />
                      <div
                        className={cn(
                          "mt-0.5 flex size-5 items-center justify-center rounded-full border-2 transition",
                          active
                            ? "border-foreground"
                            : "border-muted-foreground/40",
                        )}
                      >
                        {active && (
                          <div className="size-2 rounded-full bg-foreground" />
                        )}
                      </div>
                      <opt.icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                      <div className="flex-1">
                        <div className="font-medium">{optionLabels[opt.title] ?? opt.title}</div>
                        {opt.note && (
                          <div className="text-xs text-muted-foreground">
                            {optionLabels[opt.note] ?? opt.note}
                          </div>
                        )}
                        {opt.value === "monobank_parts" && (
                          <div className="tabular mt-1 text-xs text-muted-foreground">
                            {formatInstallment(orderTotalUah, 4)}
                          </div>
                        )}
                        {opt.value === "monopay" && (
                          <div className="tabular mt-1 text-xs text-muted-foreground">
                            {ui("withFee")}{" "}
                            <span className="font-semibold text-foreground">
                              {formatPrice(monopayTotalUah)}
                            </span>
                          </div>
                        )}
                        {opt.value === "cod" && codDisabled && (
                          <div className="mt-1 text-xs text-destructive">
                            {ui("noPickup")}
                          </div>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
              <div className="mt-4 text-[11px] uppercase tracking-wider text-muted-foreground">
                {ui("otherMethods")}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {visiblePaymentOptions("other").map((opt) => {
                  const active = paymentMethod === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-md border p-3 text-xs transition",
                        active
                          ? "border-foreground bg-surface-elevated"
                          : "border-border hover:border-white/20",
                      )}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        className="sr-only"
                        {...register("paymentMethod")}
                      />
                      <opt.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{optionLabels[opt.title] ?? opt.title}</div>
                        {opt.note && (
                          <div className="text-[11px] text-muted-foreground">
                            {optionLabels[opt.note] ?? opt.note}
                          </div>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* 4 · CONFIRM */}
        <section className="rounded-lg border border-border bg-surface p-6">
          <SectionNumber
            n={CHECKOUT_CONTACTS_ONLY ? "2" : "4"}
            title={ui("ready")}
          />
          <div className="mt-5 space-y-4">
            {CHECKOUT_CONTACTS_ONLY ? (
              <p className="text-sm text-muted-foreground">
                {ui("managerCall")}
              </p>
            ) : (
              <>
                <Field label={ui("comment")} hint={ui("optional")}>
                  <textarea
                    {...register("customerComment")}
                    rows={3}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:border-ring focus-visible:outline-none"
                    placeholder={ui("commentHint")}
                  />
                </Field>

                <label className="flex cursor-pointer items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    {...register("consent")}
                    className="mt-0.5 size-4 shrink-0 rounded border-border"
                  />
                  <span className="text-muted-foreground">
                    {ui("agree")}{" "}
                    <Link
                      href="/legal/publichna-oferta"
                      className="text-foreground underline underline-offset-4"
                    >
                      {ui("offerLink")}
                    </Link>{" "}
                    {ui("and")}{" "}
                    <Link
                      href="/legal/politika-konfidentsiynosti"
                      className="text-foreground underline underline-offset-4"
                    >
                      {ui("privacyLink")}
                    </Link>
                  </span>
                </label>
                {errors.consent?.message && (
                  <div className="text-xs text-destructive">
                    {errors.consent.message}
                  </div>
                )}
              </>
            )}

            {submitError && (
              <p className="text-center text-sm text-destructive">
                {ui("orderError")}
              </p>
            )}
            <TechButton
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? ui("ordering")
                : CHECKOUT_CONTACTS_ONLY
                  ? ui("request")
                  : ui("confirmOrder")}
            </TechButton>
            {CHECKOUT_CONTACTS_ONLY && (
              <p className="text-center text-xs text-muted-foreground">
                {ui("buttonConsent")}{" "}
                <Link
                  href="/legal/publichna-oferta"
                  className="text-foreground underline underline-offset-4"
                >
                  {ui("offerLink")}
                </Link>{" "}
                {ui("and")}{" "}
                <Link
                  href="/legal/politika-konfidentsiynosti"
                  className="text-foreground underline underline-offset-4"
                >
                  {ui("privacyLink")}
                </Link>
              </p>
            )}
            <p className="text-center text-[11px] uppercase tracking-wider text-muted-foreground">
              {ui("warrantyShort")}
            </p>
          </div>
        </section>
      </div>

      {/* SUMMARY */}
      <aside className="h-fit space-y-4 rounded-lg border border-border bg-surface p-5 md:sticky md:top-20">
        <div className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground">
          {ui("yourOrder")}
        </div>
        <ul className="space-y-3">
          {cartItems.map((item) => {
            const isBuild = item.itemType === "build";
            const key = cartLineKey({
              slug: item.slug,
              options: item.options,
              colorCode: item.colorCode,
            });
            const imageSrc = item.image;
            return (
              <li
                key={key}
                className="flex items-start gap-3"
                style={
                  isBuild
                    ? {
                        ["--sku" as string]:
                          SKU_ACCENTS[item.slug as keyof typeof SKU_ACCENTS],
                      }
                    : undefined
                }
              >
                <div className="relative size-12 shrink-0 overflow-hidden rounded-md">
                  {isBuild && (
                    <ChassisArt
                      compact
                      className="absolute inset-0 size-full"
                    />
                  )}
                  {imageSrc && (
                    <SanityImage
                      src={imageSrc}
                      alt=""
                      fill
                      sizes="48px"
                      className="relative z-10 object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-bold uppercase">
                    {deviceLabels(item).name}
                  </div>
                  {item.colorName && (
                    <div className="mt-0.5 text-[10px] text-muted-foreground">
                      {ui("color")} {deviceLabels(item).color}
                    </div>
                  )}
                  {item.options && item.options.length > 0 && (
                    <ul className="mt-0.5 text-[10px] text-muted-foreground">
                      {item.options.map((o) => (
                        <li key={`${o.groupId}:${o.optionId}`}>
                          {catalogLabel(locale, o.groupLabel)}: {catalogLabel(locale, o.optionLabel)}
                        </li>
                      ))}
                    </ul>
                  )}
                  {item.quantity > 1 && (
                    <div className="text-xs text-muted-foreground">
                      × {item.quantity}
                    </div>
                  )}
                </div>
                <div className="tabular shrink-0 text-sm font-semibold">
                  {formatPrice(item.unitPriceUah * item.quantity)}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="space-y-1.5 border-t border-border pt-4 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>{ui("itemsSubtotal")}</span>
            <span className="tabular">{formatPrice(cartTotal)}</span>
          </div>
          {discountUah > 0 && appliedPromo ? (
            <div className="flex justify-between text-emerald-400/90">
              <span>{ui("promoCode")} {appliedPromo.promo.code}</span>
              <span className="tabular">−{formatPrice(discountUah)}</span>
            </div>
          ) : null}
          {!CHECKOUT_CONTACTS_ONLY && (
            <div className="flex justify-between text-muted-foreground">
              <span>{ui("delivery")}</span>
              <span>{deliverySummaryLabel(ui, deliveryMethod)}</span>
            </div>
          )}
        </div>

        <div className="rounded-md border border-border bg-background/50 p-3">
          <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
            <Tag className="size-3.5" aria-hidden />
            {ui("promoCode")}
          </div>
          {appliedPromo ? (
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-display text-sm font-bold uppercase tracking-wide">
                  {appliedPromo.promo.code}
                </div>
                <div className="text-xs text-emerald-400/90">
                  {ui("applied")}{formatPrice(discountUah)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAppliedPromo(null);
                  setAppliedCode(null);
                  setPromoInput("");
                  setPromoError(null);
                }}
                className="rounded-md p-1.5 text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
                aria-label={ui("removePromo")}
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase());
                    setPromoError(null);
                  }}
                  placeholder={ui("enterPromo")}
                  className="h-9"
                  autoComplete="off"
                />
                <TechButton
                  type="button"
                  size="sm"
                  className="shrink-0 px-4"
                  disabled={promoLoading || !promoInput.trim()}
                  onClick={() => void applyPromoCode(promoInput)}
                >
                  {promoLoading ? "…" : "OK"}
                </TechButton>
              </div>
              {promoError ? (
                <p className="text-xs text-destructive">{promoError}</p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  {ui("promoHint")}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-border pt-3">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {CHECKOUT_CONTACTS_ONLY ? ui("total") : ui("payable")}
          </div>
          <div className="tabular font-heading text-3xl font-bold">
            {!CHECKOUT_CONTACTS_ONLY && paymentMethod === "monopay"
              ? formatPrice(monopayTotalUah)
              : formatPrice(orderTotalUah)}
          </div>
          {paymentMethod === "monobank_parts" && (
            <div className="tabular mt-1 text-xs text-muted-foreground">
              {formatInstallment(orderTotalUah, 4)} {ui("monoNoInterest")}
            </div>
          )}
        </div>
      </aside>
    </form>
  );
}

function SectionNumber({ n, title }: { n: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="tabular flex size-8 items-center justify-center rounded-md border border-border bg-background font-display text-sm font-bold">
        {n}
      </div>
      <h2 className="font-display text-xl font-bold">{title}</h2>
    </div>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
