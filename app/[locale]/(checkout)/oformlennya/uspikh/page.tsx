import { getTranslations } from "next-intl/server";
import { initLocale, type LocaleParams } from "@/i18n/page";
import type { Metadata } from "next";
import { TechButtonLink } from "@/components/shared/TechButtonPrimitives";
import { Check } from "lucide-react";

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
  const locale = await initLocale(params);
  const ui = await getTranslations({ locale, namespace: "ui" });
  return {
    title: { absolute: ui("orderPlaced") },
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function SuccessPage({
  params: localeParams,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await initLocale(localeParams);
  const ui = await getTranslations("ui");
  const params = await searchParams;
  const orderNumber = params.order ?? "UA-XXXXXX-XXXX";

  return (
    <div className="container-narrow py-16 md:py-24">
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-brand-primary/15">
          <Check className="size-8 text-brand-primary" strokeWidth={3} />
        </div>
        <h1 className="font-display text-3xl font-bold md:text-4xl">
          {ui("thanks")}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {ui("orderReceived")}
        </p>
        <div className="tabular mt-1 rounded-md border border-border bg-surface px-3 py-1.5 font-body text-sm">
          {orderNumber}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <TechButtonLink href="/" variant="white" className="h-12">
          {ui("backHome")}
        </TechButtonLink>
        <TechButtonLink href="/pk" variant="primary" className="h-12">
          {ui("browse")}
        </TechButtonLink>
      </div>
    </div>
  );
}
