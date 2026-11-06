import type { Metadata, Viewport } from "next";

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
