"use client";

import {createContext, useContext} from "react";
import {useLocale} from "next-intl";
import type {CartItem} from "@/lib/cartStore";

type Names = [string, string];
export type CartLabels = Record<string, {name: Names; colors: Record<string, Names>}>;
const DeviceLabels = createContext<CartLabels>({});
export function DeviceLabelProvider({value, children}: {value: CartLabels; children: React.ReactNode}) {
  return <DeviceLabels.Provider value={value}>{children}</DeviceLabels.Provider>;
}

// Уже добавленные аксессуары показываем на языке страницы. В хранилище
// остаются прежние ключи варианта и выбранные покупателем данные.
export function useDeviceLabels() {
  const labels = useContext(DeviceLabels);
  const index = useLocale() === "ru" ? 1 : 0;
  return (item: Pick<CartItem, "itemType" | "slug" | "name" | "colorCode" | "colorName">) => {
    const product = item.itemType === "accessory" ? labels[item.slug] : undefined;
    return {
      name: product?.name?.[index] ?? item.name,
      color: product?.colors?.[item.colorCode ?? ""]?.[index] ?? item.colorName,
    };
  };
}
