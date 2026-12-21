export const LOCAL_ORIGIN = "http://127.0.0.1:3042";
export const PUBLIC_ORIGIN = "https://www.kondorpc.com.ua";

export function checkedOrigin(local: boolean, configured?: string) {
  if (local) return LOCAL_ORIGIN;
  if (configured?.replace(/\/+$/, "") !== PUBLIC_ORIGIN) {
    throw new Error("Проверьте NEXT_PUBLIC_SITE_URL перед рабочей сборкой Kondor PC");
  }
  return PUBLIC_ORIGIN;
}
