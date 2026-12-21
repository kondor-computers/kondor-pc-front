import { notFound } from "next/navigation";
import { initLocale, type LocaleParams } from "@/i18n/page";

export default async function UnknownPage({ params }: { params: LocaleParams }) {
  await initLocale(params);
  notFound();
}
