import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ChevronRight } from "lucide-react";
import type { ResolvedPageContext } from "@/lib/data/types";

export function Breadcrumbs({
  pageContext,
}: {
  pageContext: ResolvedPageContext;
}) {
  const ui = useTranslations("ui");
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
        <li aria-hidden>
          <ChevronRight className="mx-1 inline size-3" />
        </li>
        <li>
          <Link
            href="/pidbir"
            className="hover:text-foreground"
          >
            {ui("pickNav")}
          </Link>
        </li>
        <li aria-hidden>
          <ChevronRight className="mx-1 inline size-3" />
        </li>
        <li aria-current="page" className="text-foreground">
          {ui("pcFor")} {pageContext.displayName}
        </li>
      </ol>
    </nav>
  );
}
