import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Maple — Interactive Steakhouse Hero",
  description:
    "Copperhorn, an invented Tribeca chophouse, and Maple, the house cow who watches the board: a hero section that follows the guest's pointer over the steaks and smiles at their doneness.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3d0b10",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
