import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { storeHref } from "@/i18n/paths";

export function ContentLink({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  const path = storeHref(href);
  if (!path.startsWith("/") || /^\/(?:\/|(?:api|images|fonts|_next|styleguide)(?:\/|$))/.test(path) ||
      /\.(?:pdf|zip|jpg|webp|png|svg|xml|txt)(?:[?#]|$)/i.test(path)) {
    return <a {...props} href={href} />;
  }
  return <Link {...props} href={path} />;
}
