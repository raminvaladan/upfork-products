import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Ellund: Hangline demo",
  description: "Hangline, a clothing rail for fashion stores. Demo store: nothing here is for sale.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* the page's margin and background: the app's own, never the demo store's stylesheet (styles-global) */}
      <body style={{ margin: 0, background: "#eee8de" }}>{children}</body>
    </html>
  );
}
