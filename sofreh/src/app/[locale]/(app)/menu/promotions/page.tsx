import { getTranslations, setRequestLocale } from "next-intl/server";
import { PromotionsView } from "@/features/menu/promotions/promotions-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "menu" });
  return { title: t("promotions.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PromotionsView />;
}
