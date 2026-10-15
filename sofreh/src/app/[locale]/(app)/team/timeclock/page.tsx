import { getTranslations, setRequestLocale } from "next-intl/server";
import { TimeclockView } from "@/features/team/timeclock-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "team" });
  return { title: t("timeclock.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <TimeclockView />;
}
