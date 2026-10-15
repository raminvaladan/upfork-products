import { getTranslations, setRequestLocale } from "next-intl/server";
import { PosScreen } from "@/features/pos/pos-screen";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pos" });
  return { title: t("title") };
}

export default async function PosPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PosScreen />;
}
