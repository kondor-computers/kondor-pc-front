import type { UiTranslator } from "@/i18n/ui";
/**
 * Site-wide primary navigation.
 * Single source of truth — consumed by Header (desktop), MobileMenu (burger),
 * and Footer. Edit here, all three update at once.
 *
 * «Промо» group is populated at runtime from Sanity `/promo/*` pages via
 * `buildNav()` in layouts. `/game-pc/*` landings are shown on `/pidbir` only.
 */

export type NavLink = { href: string; label: string };
export type NavGroup = { label: string; children: NavLink[] };
export type NavEntry = NavLink | NavGroup;

export const isNavGroup = (n: NavEntry): n is NavGroup => "children" in n;

function optionalGroup(label: string, links: NavLink[]): NavGroup | null {
  return links.length > 0 ? { label, children: links } : null;
}

/** Merge static nav with Sanity-driven «Підбірки» and «Промо» links. */
export function buildNav(
  ui: UiTranslator,
  pidbirkyLinks: NavLink[],
  promoLinks: NavLink[] = [],
): NavEntry[] {
  const PIDBIRKY_GROUP_LABEL = ui("collections");
  const PROMO_GROUP_LABEL = ui("promo");

  /** Static nav entries — everything except dynamic Sanity groups. */
  const STATIC_NAV: NavEntry[] = [
    { href: "/pk", label: ui("gamingPcs") },
    { href: "/catalog", label: ui("accessories") },
    { href: "/pidbir", label: ui("pickNav") },
    { href: "/sborka", label: ui("custom") },
    { href: "/blog", label: ui("blog") },
    {
      label: ui("serviceNav"),
      children: [
        { href: "/garantiya", label: ui("warranty") },
        { href: "/dostavka-oplata", label: ui("deliveryPayment") },
        { href: "/kontakty", label: ui("contacts") },
      ],
    },
  ];
  const beforeBlog = STATIC_NAV.slice(0, 4);
  const afterDynamic = STATIC_NAV.slice(4);

  const dynamicGroups = [
    optionalGroup(PIDBIRKY_GROUP_LABEL, pidbirkyLinks),
    optionalGroup(PROMO_GROUP_LABEL, promoLinks),
  ].filter((g): g is NavGroup => g !== null);

  return [...beforeBlog, ...dynamicGroups, ...afterDynamic];
}

/** Footer column layout derived from nav entries. */
export function buildNavColumns(ui: UiTranslator, nav: NavEntry[]) {
  const flat: NavLink[] = [];
  const groups: { title: string; links: NavLink[] }[] = [];
  for (const item of nav) {
    if (isNavGroup(item)) {
      groups.push({ title: item.label, links: item.children });
    } else {
      flat.push(item);
    }
  }
  return [{ title: ui("sections"), links: flat }, ...groups];
}
