"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { createContext, Suspense, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { localePath } from "@/i18n/paths";
import { isolated } from "@/lib/isolation";
import { cn } from "@/lib/utils";

const AvailableTranslations = createContext<string[] | null>(null);

export function TranslationProvider({ paths, children }: { paths: string[] | null; children: React.ReactNode }) {
  return <AvailableTranslations.Provider value={paths}>{children}</AvailableTranslations.Provider>;
}

function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  window.addEventListener("popstate", change);
  return () => {
    window.removeEventListener("hashchange", change);
    window.removeEventListener("popstate", change);
  };
}

function Options({ suffix = "" }: { suffix?: string }) {
  const current = useLocale();
  const pathname = usePathname();
  const t = useTranslations("navigation");
  const paths = useContext(AvailableTranslations);
  const path = localePath(pathname, "uk");
  if (paths && current === "uk" && !path.startsWith("/oformlennya") && !paths.includes(path)) return null;
  return (
    <div role="group" aria-label={t("language")}
      className="inline-flex shrink-0 items-center text-xs font-semibold tracking-wider lg:text-[10px] xl:text-xs">
      {(["uk", "ru"] as const).map(locale => {
        const active = locale === current;
        const label = locale === "uk" ? "UA" : "RU";
        const title = locale === "uk" ? "Українська" : "Русский";
        const style = "inline-flex min-h-10 items-center px-2 lg:min-h-8 lg:px-1.5";
        return (
          <span key={locale} className="inline-flex items-center">
            {locale === "ru" && <span aria-hidden className="text-white/35">/</span>}
            {active ? (
              <span className={cn(style, "text-[#09B5FF]")} lang={locale} aria-current="true" aria-label={title}>{label}</span>
            ) : (
              <Link href={localePath(pathname + suffix, locale)}
                hrefLang={locale} lang={locale} aria-label={title} prefetch={false}
                onNavigate={() => window.dispatchEvent(new Event("kondor:language-change"))}
                className={cn(style, "text-white/75 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#09B5FF]")}>
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </div>
  );
}

// Пока Next получает параметры адреса, ссылка должна оставаться тем же DOM-узлом.
// Иначе между нажатием и отпусканием мыши React успевает заменить ссылку.
function SearchSync({ update }: { update: (value: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => update(search ? "?" + search : ""), [search, update]);
  return null;
}

function Switcher() {
  const [search, setSearch] = useState("");
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  return (
    <>
      <Options suffix={search + hash} />
      <Suspense fallback={null}><SearchSync update={setSearch} /></Suspense>
    </>
  );
}

export function LanguageSwitcher() {
  return isolated ? <Switcher /> : null;
}
