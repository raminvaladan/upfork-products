import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { PosShell } from "@/features/pos/pos-shell";

/** The POS has its own full-height, touch-first shell: no back-office sidebar or topbar. */
export default async function PosLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PosShell>{children}</PosShell>;
}
