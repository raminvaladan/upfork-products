import { getTranslations, setRequestLocale } from "next-intl/server";
import { PaymentsView } from "@/features/finance/payments-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "finance" });
  return { title: t("payments.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PaymentsView />;
}
