import type { Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GuestMenu } from "@/features/guest/guest-menu";

export const viewport: Viewport = { themeColor: "#1B120D", width: "device-width", initialScale: 1, viewportFit: "cover" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string; table: string }> }) {
  const { locale, table } = await params;
  const t = await getTranslations({ locale, namespace: "guest" });
  return { title: t("metaTitle", { code: table.toUpperCase() }) };
}

export default async function Page({ params }: { params: Promise<{ locale: string; table: string }> }) {
  const { locale, table } = await params;
  setRequestLocale(locale);
  return <GuestMenu tableCode={table} />;
}
