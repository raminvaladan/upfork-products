import { getTranslations, setRequestLocale } from "next-intl/server";
import { CustomersView } from "@/features/guests/customers-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "guests" });
  return { title: t("customers.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CustomersView />;
}
