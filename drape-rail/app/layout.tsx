import type { Metadata, Viewport } from "next";
import "@fontsource/instrument-serif/400.css";
import "@fontsource-variable/hanken-grotesk";
import "@/registry/hangline/hangline.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ellund: Hangline demo",
  description: "Hangline, a clothing rail for fashion stores. Demo store: nothing here is for sale.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
