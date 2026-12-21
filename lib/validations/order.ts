import type { UiTranslator } from "@/i18n/ui";
import { z } from "zod";
import { CHECKOUT_CONTACTS_ONLY } from "@/lib/checkout/mode";

const PHONE_REGEX = /^\+380\d{9}$/;

export const DELIVERY_METHODS = [
  "np_branch",
  "np_courier",
  "self_pickup",
] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export const PAYMENT_METHODS = [
  "cod",
  "monopay",
  "installment",
  "monobank_parts",
  "privat_parts",
  "pumb_parts",
  "iban_individual",
  "iban_business",
  "crypto",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const baseContact = (ui: UiTranslator) => z.object({
  customerName: z
    .string()
    .min(3, ui("enterFullName"))
    .refine((v) => v.trim().split(/\s+/).length >= 2, {
      message: ui("fullNameRequired"),
    }),
  customerPhone: z
    .string()
    .regex(PHONE_REGEX, ui("format")),
  customerTelegram: z
    .string()
    .min(2, ui("enterHandle"))
    .max(64, ui("tooLong")),
});

export const orderSchema = (ui: UiTranslator) => baseContact(ui).extend({
  deliveryMethod: z.enum(DELIVERY_METHODS),
  deliveryCity: z.string().optional(),
  deliveryCityRef: z.string().optional(),
  deliveryBranchNumber: z.string().optional(),
  deliveryAddress: z.string().optional(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  customerComment: z.string().max(500, ui("longMessage")).optional().or(z.literal("")),
  consent: z.literal(true, {
    message: ui("acceptOffer"),
  }),
}).superRefine((v, ctx) => {
  // Режим «тільки контакти»: доставку не збираємо, менеджер уточнить сам.
  if (CHECKOUT_CONTACTS_ONLY) return;
  if (v.deliveryMethod === "np_branch") {
    if (!v.deliveryCity) ctx.addIssue({ code: "custom", path: ["deliveryCity"], message: ui("chooseCity") });
    if (!v.deliveryBranchNumber) ctx.addIssue({ code: "custom", path: ["deliveryBranchNumber"], message: ui("chooseBranch") });
  }
  if (v.deliveryMethod === "np_courier") {
    if (!v.deliveryCity) ctx.addIssue({ code: "custom", path: ["deliveryCity"], message: ui("chooseCity") });
    if (!v.deliveryAddress) ctx.addIssue({ code: "custom", path: ["deliveryAddress"], message: ui("enterAddress") });
  }
});

export type OrderFormValues = z.infer<ReturnType<typeof orderSchema>>;

export const customBuildSchema = (ui: UiTranslator) => baseContact(ui).extend({
  budgetMin: z.number().int().min(10000),
  budgetMax: z.number().int().max(300000),
  task: z.enum([
    "gaming",
    "gaming_stream",
    "work",
    "universal",
    "other",
  ]),
  games: z.string().max(500, ui("longMessage")).optional().or(z.literal("")),
  wishes: z.string().max(500, ui("longMessage")).optional().or(z.literal("")),
  preferredTime: z.enum(["10-14", "14-18", "18-21", "any"]),
  channel: z.enum(["telegram", "viber", "whatsapp", "phone"]),
});
export type CustomBuildValues = z.infer<ReturnType<typeof customBuildSchema>>;
