import { getTranslations, setRequestLocale } from "next-intl/server";
import { CustomerPage } from "@/features/guests/customer-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "guests" });
  return { title: t("customers.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <CustomerPage id={id} />;
}
