/** Значение фиксируется next.config.ts для сервера и браузера. */
export const isolated = process.env.NEXT_PUBLIC_KONDOR_LOCAL !== "0";

// Отдельный режим для проверки возврата к UA без включения внешних интеграций.
const uaOnly = process.env.NEXT_PUBLIC_KONDOR_UA_ONLY === "1";
// Аварийный режим сохраняет подстановку цен и базовых комплектаций в UA.
export const publishedContent = !isolated && (uaOnly || process.env.NEXT_PUBLIC_KONDOR_PUBLISHED_RU === "1");
export const publishedRu = publishedContent && !uaOnly;
export const ruEnabled = !uaOnly && (isolated || publishedRu);

// Отдельный стенд локального редактора. Никаких запросов к рабочей CMS.
export const localEditor = isolated && process.env.KONDOR_CMS_REHEARSAL === "1" && process.env.KONDOR_LOCAL_EDITOR === "1";
