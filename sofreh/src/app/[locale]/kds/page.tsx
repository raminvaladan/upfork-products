import { getTranslations, setRequestLocale } from "next-intl/server";
import { KdsScreen } from "@/features/kds/kds-screen";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "kds" });
  return { title: t("title") };
}

export default async function KdsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <KdsScreen />;
}
