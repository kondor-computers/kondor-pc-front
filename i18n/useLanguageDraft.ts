"use client";

import { useEffect, useRef } from "react";

// При клиентской смене языка [locale] перемонтируется. Передаём данные один раз
// в памяти текущей вкладки, без cookies, localStorage и параметров URL.
export function createLanguageDraft<T>() {
  let draft: T | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return function useLanguageDraft(save: () => T, restore: (value: T) => void) {
    const callbacks = useRef({ save, restore });
    useEffect(() => { callbacks.current = { save, restore }; });
    useEffect(() => {
      if (draft !== undefined) {
        const value = draft;
        draft = undefined;
        clearTimeout(timer);
        callbacks.current.restore(value);
      }
      function capture() {
        draft = callbacks.current.save();
        clearTimeout(timer);
        timer = setTimeout(() => { draft = undefined; }, 30_000);
      }
      window.addEventListener("kondor:language-change", capture);
      return () => window.removeEventListener("kondor:language-change", capture);
    }, []);
  };
}
