import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/features/settings/section-keys";
import { SettingsView } from "@/features/settings/settings-view";

export function generateStaticParams() {
  return SETTINGS_SECTIONS.map((section) => ({ section }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; section: string }> }) {
  const { locale, section } = await params;
  const t = await getTranslations({ locale, namespace: "settings" });
  return { title: SETTINGS_SECTIONS.includes(section as SettingsSection) ? t(`sections.${section as SettingsSection}.title`) : t("title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string; section: string }> }) {
  const { locale, section } = await params;
  if (!SETTINGS_SECTIONS.includes(section as SettingsSection)) notFound();
  setRequestLocale(locale);
  return <SettingsView section={section as SettingsSection} />;
}
