import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";

/** The timeclock kiosk runs full screen on a wall tablet: no back-office shell. */
export default async function KioskLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return children;
}
