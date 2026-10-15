import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { AuthShell } from "@/features/auth/auth-shell";

/** Sign-in, register, recovery and staff PIN share the split layout (no back-office shell). */
export default async function AuthLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AuthShell>{children}</AuthShell>;
}
