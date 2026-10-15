import { getTranslations, setRequestLocale } from "next-intl/server";
import { InvoiceEditor } from "@/features/finance/invoice-editor";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "finance" });
  return { title: t("editor.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <InvoiceEditor />;
}
