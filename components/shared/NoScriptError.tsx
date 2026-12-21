"use client";

import { useServerInsertedHTML } from "next/navigation";
import type { Locale } from "@/i18n/routing";

// Next 15 в ответ на notFound() отдаёт пустой документ __next_error__
// до гидратации. При выключенных скриптах покажем текст и на нём.
export function NoScriptError({ locale }: { locale: Locale }) {
  const message = locale === "ru"
    ? "Страница недоступна. Проверьте адрес или вернитесь назад."
    : "Сторінка недоступна. Перевірте адресу або поверніться назад.";
  useServerInsertedHTML(() => (
    <noscript>
      <style>{`
        html#__next_error__ body {
          margin: 0; background: #080b10; color: white;
          display: grid; min-height: 100vh; place-items: center;
        }
        html#__next_error__ body::before {
          content: "${message}"; max-width: 24em; padding: 1.5rem;
          text-align: center; font: 600 1.25rem/1.5 system-ui;
        }
      `}</style>
    </noscript>
  ));
  return null;
}
