/** Значение фиксируется next.config.ts для сервера и браузера. */
export const isolated = process.env.NEXT_PUBLIC_KONDOR_LOCAL !== "0";

// Отдельный режим для проверки возврата к UA без включения внешних интеграций.
export const ruEnabled = isolated && process.env.NEXT_PUBLIC_KONDOR_UA_ONLY !== "1";
