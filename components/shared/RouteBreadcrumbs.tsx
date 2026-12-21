"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { ChevronRight } from "lucide-react";

function humanizeSlug(segment: string): string {
  const decoded = decodeURIComponent(segment);
  return decoded
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function RouteBreadcrumbs() {
  const ui = useTranslations("ui");
  const LABELS: Record<string, string> = {
    pk: ui("gamingPcs"),
    catalog: ui("accessories"),
    pidbir: ui("pickNav"),
    rezultat: ui("result"),
    sborka: ui("custom"),
    garantiya: ui("warranty"),
    "dostavka-oplata": ui("deliveryPayment"),
    kontakty: ui("contacts"),
    legal: ui("legal"),
    "publichna-oferta": ui("offer"),
    "politika-konfidentsiynosti": ui("privacy"),
    "pravova-informatsiya": ui("legalDetails"),
    blog: ui("blog"),
    "game-pc": ui("gamingPcs"),
    promo: "Промо",
    styleguide: "Styleguide",
    oformlennya: ui("checkoutShort"),
    uspikh: ui("confirmation"),
  };
  const pathname = usePathname();
  if (!pathname || pathname === "/") return null;
  if (pathname.startsWith("/game-pc/") || pathname.startsWith("/promo/"))
    return null;
  if (pathname.startsWith("/blog")) return null;

  const rawSegments = pathname.split("/").filter(Boolean);
  if (rawSegments.length === 0) return null;

  // /legal/* has no index page — skip the "legal" crumb, link only the document slug.
  const isLegalChild =
    rawSegments[0] === "legal" && rawSegments.length > 1;
  const segments = isLegalChild ? rawSegments.slice(1) : rawSegments;
  const basePath = isLegalChild ? "/legal" : "";

  const crumbs = segments.map((segment, index) => ({
    label: LABELS[segment] ?? humanizeSlug(segment),
    href: `${basePath}/${segments.slice(0, index + 1).join("/")}`,
  }));

  return (
    <nav
      aria-label={ui("breadcrumbs")}
      className="container-site py-7 lg:pt-9 text-xs text-muted-foreground"
    >
      <ol className="flex flex-wrap items-center">
        <li>
          <Link href="/" className="hover:text-foreground">
            {ui("home")}
          </Link>
        </li>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <li key={crumb.href} className="inline-flex items-center">
              <ChevronRight className="mx-1 inline size-3" />
              {isLast ? (
                <span className="text-foreground">{crumb.label}</span>
              ) : (
                <Link href={crumb.href} className="hover:text-foreground">
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
