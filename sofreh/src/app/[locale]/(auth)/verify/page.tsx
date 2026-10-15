import { getTranslations, setRequestLocale } from "next-intl/server";
import { VerifyForm } from "@/features/auth/recovery";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("verify.title") };
}

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ email?: string }> }) {
  const { locale } = await params;
  const { email } = await searchParams;
  setRequestLocale(locale);
  return <VerifyForm email={email} />;
}
