import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Duet Sidebar — a glass dock and menu for React",
  description:
    "Two slabs of crimson-lit glass that work as a pair: a slim icon dock with a glowing indicator, and a full menu that unfurls beside it from the brand mark. One selection, sympathetic hover, channels that expand in place, Settings and Help views, an account switcher, light, dark and auto themes, five glass tints, RTL and a phone bottom dock with a sheet.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf6f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0507" },
  ],
};

/* The demo starts dark (the reference is dark); a saved choice ("light", "dark" or "system") wins. Runs before paint. */
const themeScript = `try{var t=localStorage.getItem("duet-demo-theme")||"dark",d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches),e=document.documentElement;e.classList.toggle("dark",d);e.classList.toggle("light",!d);e.style.colorScheme=d?"dark":"light"}catch(_){document.documentElement.classList.add("dark")}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-svh antialiased">{children}</body>
    </html>
  );
}
