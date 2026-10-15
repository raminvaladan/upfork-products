import { getTranslations, setRequestLocale } from "next-intl/server";
import { Kiosk } from "@/features/team/kiosk";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "team" });
  return { title: t("kiosk.title") };
}

export default async function KioskPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Kiosk />;
}
