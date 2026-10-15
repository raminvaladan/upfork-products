import { getTranslations, setRequestLocale } from "next-intl/server";
import { FloorView } from "@/features/floor/floor-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "floor" });
  return { title: t("title") };
}

/** The floor plan; <FloorView> guards it with the "floor" permission once the data is ready. */
export default async function FloorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <FloorView />;
}
