import { getTranslations, setRequestLocale } from "next-intl/server";
import { MaintenanceView } from "@/features/system/system-pages";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "system" });
  return { title: t("maintenance.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MaintenanceView />;
}
