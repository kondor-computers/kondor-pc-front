import { readFileSync } from "node:fs";
import type { SanityClient } from "@sanity/client";
import { isolated } from "@/lib/isolation";
import { sanityPcClient as pc } from "@/lib/sanity-pc/client";
import { sanityClient as devices } from "./client";
import { contentClient as content } from "./contentClient";
import { LANDING_NAV_BY_PREFIX, LANDING_SLUGS_BY_PREFIX } from "./landingQueries";

type Params = Record<string, unknown>;
type Entry = { project: string; query: string; params: Params; result: unknown };
let snapshot: Entry[] | undefined;

function find(project: string, query: string, params: Params) {
  snapshot ??= JSON.parse(readFileSync(".local/published.json", "utf8")) as Entry[];
  return snapshot.find(e => e.project === project && e.query === query &&
    Object.keys(e.params).length === Object.keys(params).length &&
    Object.keys(params).every(k => params[k] === e.params[k]));
}

function reader(client: SanityClient): Pick<SanityClient, "fetch"> {
  if (!isolated) return client;
  const project = client.config().projectId!;
  const fetchLocal = async (query: string, params: Params = {}) => {
    const row = find(project, query, params);
    if (row) return structuredClone(row.result);
    // В кэше 3.5 часть списков есть только в проекции для меню.
    if (query === LANDING_SLUGS_BY_PREFIX) {
      return structuredClone(find(project, LANDING_NAV_BY_PREFIX, params)?.result ?? []);
    }
    if ("slug" in params || "documentId" in params) return null;
    throw new Error("Запроса нет в локальном снимке. Доступ к Sanity отключён.");
  };
  return { fetch: fetchLocal as SanityClient["fetch"] };
}

export const sanityPcClient = reader(pc);
export const sanityClient = reader(devices);
export const contentClient = reader(content);
