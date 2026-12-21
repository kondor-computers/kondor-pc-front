// Только локальный кэш опубликованных GET-запросов. Сетевого режима нет.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const dir = ".next/cache/fetch-cache";
const entries = [];
for (const file of readdirSync(dir, { withFileTypes: true })) {
  if (!file.isFile()) continue;
  const { data } = JSON.parse(readFileSync(dir + "/" + file.name, "utf8"));
  if (!data?.url || data.status !== 200) continue;
  const { hostname, pathname, searchParams } = new URL(data.url);
  if (!["if6dzz62.apicdn.sanity.io", "qmszlzqu.apicdn.sanity.io"].includes(hostname) ||
      !pathname.endsWith("/data/query/production") || searchParams.get("perspective") !== "published") continue;
  const query = searchParams.get("query");
  if (!query || /_type\s*==\s*"promoCode"|customer|orderNumber|token/i.test(query)) continue;
  const params = {};
  for (const [key, value] of searchParams) {
    if (key.startsWith("$")) params[key.slice(1)] = JSON.parse(value);
  }
  const { result } = JSON.parse(Buffer.from(data.body, "base64").toString("utf8"),
    (key, value) => key === "reviews" ? [] : value);
  entries.push({ project: hostname.split(".")[0], query, params, result });
}
if (!entries.some(e => e.query.includes('_type == "build"') && e.query.length > 500))
  throw new Error("Нет снимка каталога ПК. Рабочая CMS не используется.");
mkdirSync(".local", { recursive: true });
writeFileSync(".local/published.json", JSON.stringify(entries), { flag: "wx" });
console.log("Локальные ответы каталога:", entries.length);
