"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { Check } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  customBuildSchema,
  type CustomBuildValues,
} from "@/lib/validations/order";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { TechButton } from "@/components/shared/TechButton";
import { cn } from "@/lib/utils";
import { formatUah } from "@/lib/format";
import { sendTelegramMessage } from "@/lib/telegram/client";
import { TG } from "@/lib/telegram/icons";
import { useState, useId } from "react";

const TASKS = [
  { value: "gaming", label: "Геймінг" },
  { value: "gaming_stream", label: "Геймінг + стрім" },
  { value: "work", label: "Робота (монтаж, 3D)" },
  { value: "universal", label: "Універсальний ПК" },
  { value: "other", label: "Щось інше" },
] as const;

const TIMES = [
  { value: "10-14", label: "10–14" },
  { value: "14-18", label: "14–18" },
  { value: "18-21", label: "18–21" },
  { value: "any", label: "Будь-який" },
] as const;

const CHANNELS = [
  { value: "telegram", label: "Telegram" },
  { value: "viber", label: "Viber" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "phone", label: "Дзвінок" },
] as const;

function labelOf<T extends { value: string; label: string }>(
  items: readonly T[],
  value: string,
) {
  return items.find((item) => item.value === value)?.label ?? value;
}

export function CustomBuildForm() {
  const ui = useTranslations("ui");
  // В уведомлениях сохраняются исходные подписи.
  const optionLabels: Record<string, string> = {
    "Геймінг": ui("gaming"),
    "Геймінг + стрім": ui("stream"),
    "Робота (монтаж, 3D)": ui("work"),
    "Універсальний ПК": ui("universal"),
    "Щось інше": ui("other"),
    "Будь-який": ui("any"),
    "Дзвінок": ui("call"),
  };
  const budgetLabelId = useId();
  const [budgetRange, setBudgetRange] = useState<[number, number]>([40, 80]);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">(
    "idle",
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CustomBuildValues>({
    resolver: zodResolver(customBuildSchema(ui)),
    defaultValues: {
      customerPhone: "+380",
      budgetMin: 40000,
      budgetMax: 80000,
      task: "gaming",
      preferredTime: "any",
      channel: "telegram",
    },
  });

  const task = watch("task");
  const preferredTime = watch("preferredTime");
  const channel = watch("channel");

  async function onSubmit(values: CustomBuildValues) {
    setSubmitStatus("idle");

    const orderNumber = `UA-CB-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.floor(Math.random() * 9000 + 1000)}`;

    const text =
      `${TG.form} <b>Заявка на кастомну збірку</b>\n` +
      `${TG.number} <b>Номер:</b> ${orderNumber}\n\n` +
      `${TG.name} <b>Ім'я:</b> ${values.customerName.trim()}\n` +
      `${TG.phone} <b>Телефон:</b> ${values.customerPhone.trim()}\n` +
      `${TG.telegram} <b>Telegram:</b> ${values.customerTelegram.trim()}\n\n` +
      `${TG.budget} <b>Бюджет:</b> ${formatUah(values.budgetMin)} ₴ — ${formatUah(values.budgetMax)} ₴\n` +
      `${TG.task} <b>Задача:</b> ${labelOf(TASKS, values.task)}\n` +
      `<b>Ігри/програми:</b> ${values.games?.trim() || "—"}\n` +
      `<b>Побажання:</b> ${values.wishes?.trim() || "—"}\n\n` +
      `${TG.time} <b>Зручний час:</b> ${labelOf(TIMES, values.preferredTime)}\n` +
      `${TG.channel} <b>Месенджер:</b> ${labelOf(CHANNELS, values.channel)}`;

    try {
      await sendTelegramMessage(text);
      setSubmitStatus("success");
    } catch {
      setSubmitStatus("error");
    }
  }

  if (submitStatus === "success") {
    return (
      <div className="flex flex-col items-center rounded-lg border border-border bg-surface px-6 py-12 text-center md:py-16">
        <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-brand-primary/15">
          <Check className="size-8 text-brand-primary" strokeWidth={3} />
        </div>
        <h2 className="font-display text-2xl font-bold md:text-3xl">
          {ui("requestThanks")}
        </h2>
        <p className="mt-3 max-w-md text-muted-foreground">
          {ui("requestReceived")}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* Budget */}
      <div className="rounded-lg border border-border bg-surface p-6">
        <Label id={budgetLabelId} className="mb-2 block">
          {ui("approxBudget")}
        </Label>
        <div className="tabular mb-3 flex items-baseline justify-between text-sm">
          <span className="font-semibold">
            {formatUah(budgetRange[0] * 1000)} ₴
          </span>
          <span className="text-muted-foreground">—</span>
          <span className="font-semibold">
            {formatUah(budgetRange[1] * 1000)} ₴
          </span>
        </div>
        <Slider
          min={20}
          max={200}
          step={5}
          value={budgetRange}
          aria-labelledby={budgetLabelId}
          thumbLabels={[ui("minBudget"), ui("maxBudget")]}
          onValueChange={(v) => {
            if (!Array.isArray(v)) return;
            const next: [number, number] = [v[0], v[1]];
            setBudgetRange(next);
            setValue("budgetMin", next[0] * 1000);
            setValue("budgetMax", next[1] * 1000);
          }}
        />
      </div>

      {/* Task */}
      <div className="rounded-lg border border-border bg-surface p-6">
        <Label className="mb-3 block">{ui("mainTask")}</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {TASKS.map((t) => {
            const active = task === t.value;
            return (
              <label
                key={t.value}
                className={cn(
                  "cursor-pointer rounded-md border p-3 text-sm transition",
                  active
                    ? "border-foreground bg-surface-elevated"
                    : "border-border hover:border-white/20",
                )}
              >
                <input
                  type="radio"
                  value={t.value}
                  className="sr-only"
                  {...register("task")}
                />
                {optionLabels[t.label] ?? t.label}
              </label>
            );
          })}
        </div>
      </div>

      {/* Games + Wishes */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-6">
          <Label className="mb-2 block">{ui("apps")}</Label>
          <textarea
            rows={4}
            placeholder={ui("appsHint")}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:border-ring focus-visible:outline-none"
            {...register("games")}
          />
        </div>
        <div className="rounded-lg border border-border bg-surface p-6">
          <Label className="mb-2 block">{ui("wishes")}</Label>
          <textarea
            rows={4}
            placeholder={ui("wishesHint")}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:border-ring focus-visible:outline-none"
            {...register("wishes")}
          />
        </div>
      </div>

      {/* Contact */}
      <div className="rounded-lg border border-border bg-surface p-6">
        <Label className="mb-4 block">{ui("contact")}</Label>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-1.5">
            <Label className="text-xs text-muted-foreground">{ui("name")}</Label>
            <Input placeholder={ui("sampleName")} {...register("customerName")} />
            {errors.customerName && (
              <p className="text-xs text-destructive">
                {errors.customerName.message}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs text-muted-foreground">{ui("phone")}</Label>
            <Input
              placeholder="+380 95 000 00 00"
              {...register("customerPhone")}
            />
            {errors.customerPhone && (
              <p className="text-xs text-destructive">
                {errors.customerPhone.message}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs text-muted-foreground">Telegram</Label>
            <Input
              placeholder={ui("handle")}
              autoComplete="username"
              {...register("customerTelegram")}
            />
            {errors.customerTelegram && (
              <p className="text-xs text-destructive">
                {errors.customerTelegram.message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <Label className="mb-2 block text-xs text-muted-foreground">
              {ui("callTime")}
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {TIMES.map((t) => (
                <label
                  key={t.value}
                  className={cn(
                    "tabular cursor-pointer rounded-md border px-3 py-1.5 text-xs transition",
                    preferredTime === t.value
                      ? "border-foreground bg-surface-elevated"
                      : "border-border hover:border-white/20",
                  )}
                >
                  <input
                    type="radio"
                    value={t.value}
                    className="sr-only"
                    {...register("preferredTime")}
                  />
                  {optionLabels[t.label] ?? t.label}
                </label>
              ))}
            </div>
          </div>
          <div>
            <Label className="mb-2 block text-xs text-muted-foreground">
              {ui("messenger")}
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {CHANNELS.map((c) => (
                <label
                  key={c.value}
                  className={cn(
                    "cursor-pointer rounded-md border px-3 py-1.5 text-xs transition",
                    channel === c.value
                      ? "border-foreground bg-surface-elevated"
                      : "border-border hover:border-white/20",
                  )}
                >
                  <input
                    type="radio"
                    value={c.value}
                    className="sr-only"
                    {...register("channel")}
                  />
                  {optionLabels[c.label] ?? c.label}
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {submitStatus === "error" && (
        <p className="text-center text-sm text-destructive">
          {ui("requestError")}
        </p>
      )}
      <TechButton
        type="submit"
        size="sm"
        variant="inverse"
        className="w-full h-[52px] font-heading tracking-normal"
        disabled={isSubmitting}
      >
        {isSubmitting ? ui("sending") : ui("sendRequest")}
      </TechButton>
      <p className="text-center text-[11px] uppercase tracking-wider text-muted-foreground">
        {ui("consent")}{" "}
        <Link
          href="/legal/politika-konfidentsiynosti"
          className="underline underline-offset-4"
        >
          {ui("privacyLink")}
        </Link>
      </p>
    </form>
  );
}
