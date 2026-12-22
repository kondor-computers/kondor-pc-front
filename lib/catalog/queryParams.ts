export type CatalogParams = Record<string, string | string[] | undefined>;

// Next передаёт повторные ключи массивом. Для одиночного фильтра
// берём первое непустое значение, для списка объединяем оба формата URL.
export function singleParam(value: CatalogParams[string]) {
  return Array.isArray(value) ? value.find(s => s.trim()) : value;
}

export function listParam(value: CatalogParams[string]): string[] {
  const values = Array.isArray(value) ? value : [value ?? ""];
  const parts = values.flatMap(s => s.split(",")).map(s => s.trim()).filter(Boolean);
  return [...new Set(parts)];
}
