import { getTranslations, setRequestLocale } from "next-intl/server";
import { ModifiersView } from "@/features/menu/modifiers/modifiers-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "menu" });
  return { title: t("modifiers.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ModifiersView />;
}
