import { getTranslations } from "next-intl/server";
import { initLocale, type LocaleParams } from "@/i18n/page";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutView } from "./CheckoutView";

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
  const locale = await initLocale(params);
  const ui = await getTranslations({ locale, namespace: "ui" });
  return {
    title: { absolute: ui("checkout") },
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function OformlennyaPage({ params: localeParams }: { params: LocaleParams }) {
  await initLocale(localeParams);
  const ui = await getTranslations("ui");
  return (
    <div className="container-site py-10 md:py-14">
      <h1 className="font-display mb-8 text-3xl font-bold md:text-4xl">
        {ui("checkout")}
      </h1>
      <Suspense
        fallback={
          <div
            className="grid gap-8 md:grid-cols-[1fr_340px]"
            aria-busy="true"
            aria-label={ui("checkoutLoading")}
          >
            <div className="space-y-10">
              <div className="h-48 animate-pulse rounded-lg bg-muted/20" />
              <div className="h-64 animate-pulse rounded-lg bg-muted/20" />
            </div>
            <div className="h-80 animate-pulse rounded-lg bg-muted/20" />
          </div>
        }
      >
        <CheckoutView />
      </Suspense>
    </div>
  );
}
