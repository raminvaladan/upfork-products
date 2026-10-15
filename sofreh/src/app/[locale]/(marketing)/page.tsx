import { getTranslations, setRequestLocale } from "next-intl/server";
import { HubView } from "@/features/hub/hub-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "hub" });
  return { title: { absolute: t("meta") } };
}

/** The demo hub: what a buyer sees first. */
export default async function Hub({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HubView />;
}
