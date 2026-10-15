import { getTranslations, setRequestLocale } from "next-intl/server";
import { CustomerScreen } from "@/features/display/customer-screen";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "display" });
  return { title: t("title") };
}

export default async function CustomerDisplayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CustomerScreen />;
}
