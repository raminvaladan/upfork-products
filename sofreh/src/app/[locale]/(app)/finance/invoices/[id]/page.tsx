import { getTranslations, setRequestLocale } from "next-intl/server";
import { InvoicePage } from "@/features/finance/invoice-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "finance" });
  return { title: t("invoices.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <InvoicePage id={id} />;
}
