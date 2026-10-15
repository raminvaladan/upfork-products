import { getTranslations, setRequestLocale } from "next-intl/server";
import { StaffPage } from "@/features/team/staff-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "team" });
  return { title: t("staff.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <StaffPage id={id} />;
}
