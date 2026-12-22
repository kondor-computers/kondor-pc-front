import { createClient } from "@sanity/client";
import { publishedContent } from "@/lib/isolation";

/**
 * Sanity client for Kondor Devices (аксесуари: клавіатури, миші, поверхні).
 * Source of truth: kondor-devices-admin, projectId `qmszlzqu`, dataset `production`.
 */
export const sanityClient = createClient({
  projectId: "qmszlzqu",
  dataset: "production",
  apiVersion: "2024-01-01",
  // После сброса кеша Next.js читаем свежую ревизию, минуя кеш Sanity CDN.
  useCdn: !publishedContent,
  perspective: "published",
});
