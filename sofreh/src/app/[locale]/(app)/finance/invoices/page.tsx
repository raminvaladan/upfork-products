import { getTranslations, setRequestLocale } from "next-intl/server";
import { InvoicesView } from "@/features/finance/invoices-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "finance" });
  return { title: t("invoices.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <InvoicesView />;
}
