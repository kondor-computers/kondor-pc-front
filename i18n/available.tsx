"use client";

import { createContext, useContext } from "react";
import { translationAvailable } from "./paths";

const AvailableTranslations = createContext<string[] | null>(null);

export function TranslationProvider({ paths, children }: { paths: string[] | null; children: React.ReactNode }) {
  return <AvailableTranslations.Provider value={paths}>{children}</AvailableTranslations.Provider>;
}

export function useTranslationAvailable(path: string) {
  const available = useTranslationLookup();
  return available(path);
}

export function useTranslationLookup() {
  const paths = useContext(AvailableTranslations);
  return (path: string) => translationAvailable(paths, path);
}
