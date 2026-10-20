import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Velvet Sidebar — a glass navigation sidebar for React",
  description:
    "A cinema-grade glass sidebar: a red active bar that travels with a stretch, a hover glow that glides, a collapse into a monogram rail, notifications, a profile switcher, search, preview flyouts, light, dark and auto themes, RTL and a phone drawer.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef0f4" },
    { media: "(prefers-color-scheme: dark)", color: "#060607" },
  ],
};

/* The demo starts dark (the reference is dark); a saved choice ("light", "dark" or "system") wins. Runs before paint. */
const themeScript = `try{var t=localStorage.getItem("velvet-demo-theme")||"dark",d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches),e=document.documentElement;e.classList.toggle("dark",d);e.classList.toggle("light",!d);e.style.colorScheme=d?"dark":"light"}catch(_){document.documentElement.classList.add("dark")}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-svh antialiased">{children}</body>
    </html>
  );
}
