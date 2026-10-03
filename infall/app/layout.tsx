import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Infall",
  description: "A ray-traced black hole hero: light bends round the hole and the disk turns, live in the browser.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
