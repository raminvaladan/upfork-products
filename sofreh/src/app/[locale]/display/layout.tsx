import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";

/** Guest-facing screens (order board, customer display): fullscreen, no back-office shell. */
export default async function DisplayLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return children;
}
