"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations();
  return (
    <main className="container-site flex min-h-screen flex-col items-center justify-center gap-6 text-center">
      <span className="text-sm text-[#09b5ff]">404</span>
      <h1 className="text-3xl font-semibold">{t("errors.notFound")}</h1>
      <Link className="underline" href="/">{t("navigation.home")}</Link>
    </main>
  );
}
