/** Значение фиксируется next.config.ts для сервера и браузера. */
export const isolated = process.env.NEXT_PUBLIC_KONDOR_LOCAL !== "0";

// Отдельный режим для проверки возврата к UA без включения внешних интеграций.
export const publishedRu = !isolated && process.env.NEXT_PUBLIC_KONDOR_PUBLISHED_RU === "1"
  && process.env.NEXT_PUBLIC_KONDOR_UA_ONLY !== "1";
export const ruEnabled = publishedRu || (isolated && process.env.NEXT_PUBLIC_KONDOR_UA_ONLY !== "1");

// Отдельный стенд локального редактора. Никаких запросов к рабочей CMS.
export const localEditor = isolated && process.env.KONDOR_CMS_REHEARSAL === "1" && process.env.KONDOR_LOCAL_EDITOR === "1";
