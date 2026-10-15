import type { ReactNode } from "react";
import "./globals.css";

/** The real root layout is app/[locale]/layout.tsx; this one only lets the locale-less not-found render. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
