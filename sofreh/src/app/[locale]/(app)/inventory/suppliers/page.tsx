import { getTranslations, setRequestLocale } from "next-intl/server";
import { SuppliersView } from "@/features/inventory/suppliers-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "inventory" });
  return { title: t("suppliers.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SuppliersView />;
}
