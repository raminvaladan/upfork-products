import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";

/** The guest menu is its own phone-sized app: no back-office shell. */
export default async function GuestLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return children;
}
