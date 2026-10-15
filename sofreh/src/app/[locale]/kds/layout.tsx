import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";

/** The kitchen display has no back-office shell: the screen is the whole window. */
export default async function KdsLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return children;
}
