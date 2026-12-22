// Тексты и цены принадлежат одному каталогу. Шаблоны ссылаются
// на slug и идентификаторы опций, а не на позицию товара в выдаче.
type Option = {
  id: string;
  priceDelta?: number;
  cpuDoc?: { priceUah: number };
  gpuDoc?: { priceUah: number };
  ramDoc?: { priceUah: number };
};
type Build = {
  slug: string;
  priceUah: number;
  targetResolution?: string;
  status?: string;
  cpuOptions?: Option[];
  gpuOptions?: Option[];
  ramOptions?: Option[];
  ssdOptions?: Option[];
};
export type Copy = Record<string, string>;

export function priceRenderer(catalog: Build[]) {
  const available = catalog.filter(b => b.status !== "archived" && b.status !== "out_of_stock" && b.priceUah > 0);
  const items = new Map(catalog.map(b => [b.slug, b]));
  const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  function number(n: number | undefined, key: string) {
    if (n === undefined || !Number.isFinite(n)) throw Error("Нет цены для " + key);
    return n;
  }
  function token(_: string, key: string) {
    const [slug, group, id] = key.split(":");
    if (slug === "min" || slug === "max") {
      const prices = available.filter(b => !group || b.targetResolution === group).map(b => b.priceUah);
      return fmt(number(Math[slug](...prices), key));
    }
    const price = (ref: string) => number(items.get(ref)?.priceUah, ref);
    if (slug === "range") {
      const prices = key.split(":").slice(1).map(price);
      return [Math.min(...prices), Math.max(...prices)].map(fmt).join("–");
    }
    if (!group) return fmt(price(slug));
    if (group !== "gpu" && group !== "cpu" && group !== "ram" && group !== "ssd") {
      throw Error("Неизвестная группа " + key);
    }
    const options: Option[] = items.get(slug)?.[`${group}Options`] ?? [];
    const option = options.find(o => o.id === id);
    const delta = group === "ssd" ? option?.priceDelta : option?.[`${group}Doc`]?.priceUah;
    return fmt(number(delta, key));
  }
  return (template: string) => template.replace(/\[\[([a-z0-9:-]+)\]\]/g, token);
}

export function renderPrices(templates: Copy, catalog: Build[]) {
  const render = priceRenderer(catalog);
  return Object.fromEntries(Object.entries(templates).map(([source, template]) =>
    [source, render(template)]));
}

// В старом перечне компонентов остались платные варианты. Выбранные
// опции, цены, артикулы и данные корзины здесь не изменяются.
export function baseComponents<T>(result: T): T {
  if (!Array.isArray(result)) return result;
  for (const b of result) {
    if (!b?.components || !b.shortTagline) continue;
    const ram = b.slug === "hyper";
    if (!ram && b.slug !== "skyon") continue;
    // Когда конфигурация в CMS изменится, приоритет у нового базового варианта.
    const options = ram ? b.ramOptions : b.gpuOptions;
    const selected = options?.find((o: {isDefault?: boolean}) => o.isDefault);
    if (selected && (ram ? selected.ramDoc?.capacityGb !== 16 :
      selected.gpuDoc?.model !== "Radeon RX 9070 16GB")) continue;
    const part = b.components.find((c: {category: string}) => c.category === (ram ? "ram" : "gpu"));
    if (!part) continue;
    if (ram && part.displayName === "32 GB DDR4 3200 MHz (2×16 GB)") {
      part.displayName = "16 GB DDR4 3200 MHz (2×8 GB)";
      part.model = "2×8 GB 3200 MHz";
      part.humanDescription = "16 GB DDR4 (2×8 GB)";
    }
    if (!ram && part.displayName === "AMD Radeon RX 9070 XT 16GB") {
      part.displayName = "AMD Radeon RX 9070 16GB";
      part.model = "Radeon RX 9070 16GB";
    }
  }
  return result;
}
